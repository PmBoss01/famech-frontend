"use client"

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react"

import { useAccount } from "@/components/portal/AccountProvider"
import { listMyJobs, sendJobLocation } from "@/lib/jobs"
import type { Job } from "@/lib/types"

export interface AppNotification {
  id: string
  title: string
  body: string
  href: string
  at: number
  read: boolean
}

interface JobsContextValue {
  pending: Job[] | null
  active: Job[] | null
  completed: Job[] | null
  refresh: () => Promise<void>
  notifications: AppNotification[]
  markAllRead: () => void
  // Browser (system-level) alerts need an explicit user click to enable.
  browserAlerts: NotificationPermission | "unsupported"
  enableBrowserAlerts: () => Promise<void>
  // Live location sharing while a job is active.
  shareLocation: boolean
  setShareLocation: (on: boolean) => void
  sharingStatus: "none" | "waiting" | "active" | "paused" | "denied"
  // The provider's own live position while they have an active job (also used
  // for their own dashboard map, whether or not they're sharing it with the owner).
  myPosition: { lat: number; lon: number } | null
}

const JobsContext = createContext<JobsContextValue | null>(null)

const POLL_MS = 15_000
const SHARE_KEY = "fomec_share_location"
const SHARE_EVERY_MS = 10_000

function beep() {
  try {
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    const ctx = new Ctx()
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = "sine"
    osc.frequency.value = 880
    gain.gain.setValueAtTime(0.15, ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.5)
    osc.connect(gain).connect(ctx.destination)
    osc.start()
    osc.stop(ctx.currentTime + 0.5)
    osc.onended = () => ctx.close()
  } catch {
    // Autoplay can be blocked until the user interacts with the page — fine.
  }
}

// Provider-side live state: keeps the job lists fresh (polling while the tab
// is visible) and turns newly arrived requests into alerts — an in-app
// notification, a short sound, and a system notification if allowed.
export function JobsProvider({ children }: { children: React.ReactNode }) {
  const { account } = useAccount()
  const [pending, setPending] = useState<Job[] | null>(null)
  const [active, setActive] = useState<Job[] | null>(null)
  const [completed, setCompleted] = useState<Job[] | null>(null)
  // Which waiting requests the provider has already seen in the bell.
  const [readIds, setReadIds] = useState<Set<string>>(new Set())
  const [browserAlerts, setBrowserAlerts] = useState<NotificationPermission | "unsupported">("unsupported")

  const [shareLocation, setShareLocationState] = useState(true)
  const [geoState, setGeoState] = useState<"waiting" | "active" | "denied">("waiting")
  const [myPosition, setMyPosition] = useState<{ lat: number; lon: number } | null>(null)

  const seenPending = useRef<Set<string> | null>(null)
  const notifyEnabled = useRef(true)

  useEffect(() => {
    notifyEnabled.current = account?.notifications_enabled ?? true
  }, [account?.notifications_enabled])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setBrowserAlerts(typeof Notification === "undefined" ? "unsupported" : Notification.permission)
  }, [])

  const refresh = useCallback(async () => {
    const [p, a, c] = await Promise.all([listMyJobs("pending"), listMyJobs("accepted"), listMyJobs("completed")])
    setActive(a)
    setCompleted(c)
    setPending(p)

    // First load just records what's already there — no alert storm on login.
    if (seenPending.current === null) {
      seenPending.current = new Set(p.map((j) => j.id))
      return
    }
    const fresh = p.filter((j) => !seenPending.current!.has(j.id))
    fresh.forEach((j) => seenPending.current!.add(j.id))
    if (fresh.length === 0 || !notifyEnabled.current) return

    beep()
    if (typeof Notification !== "undefined" && Notification.permission === "granted") {
      const first = fresh[0]
      new Notification(fresh.length > 1 ? `${fresh.length} new requests nearby` : "New request nearby", {
        body: first.request.description,
      })
    }
  }, [])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    refresh().catch(() => {})
    const interval = setInterval(() => {
      if (document.visibilityState === "visible") refresh().catch(() => {})
    }, POLL_MS)
    const onVisible = () => {
      if (document.visibilityState === "visible") refresh().catch(() => {})
    }
    document.addEventListener("visibilitychange", onVisible)
    return () => {
      clearInterval(interval)
      document.removeEventListener("visibilitychange", onVisible)
    }
  }, [refresh])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setShareLocationState(localStorage.getItem(SHARE_KEY) !== "0")
  }, [])

  const setShareLocation = useCallback((on: boolean) => {
    setShareLocationState(on)
    localStorage.setItem(SHARE_KEY, on ? "1" : "0")
  }, [])

  // While the provider has an accepted job, stream their position to it so the
  // car owner can follow along. Stops the moment there's no active job or the
  // provider pauses sharing.
  const activeIds = (active ?? []).map((j) => j.id).join(",")
  useEffect(() => {
    if (!activeIds) return
    if (typeof navigator === "undefined" || !navigator.geolocation) return
    const ids = activeIds.split(",")
    let latest: { lat: number; lon: number } | null = null
    let lastSent = 0

    // What the owner sees is only updated while sharing is on; the provider's
    // own map always follows them.
    const push = () => {
      if (!latest || !shareLocation) return
      lastSent = Date.now()
      const { lat, lon } = latest
      ids.forEach((id) => sendJobLocation(id, lat, lon).catch(() => {}))
    }

    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        latest = { lat: pos.coords.latitude, lon: pos.coords.longitude }
        setMyPosition(latest)
        setGeoState("active")
        if (Date.now() - lastSent >= SHARE_EVERY_MS) push()
      },
      () => setGeoState("denied"),
      { enableHighAccuracy: true, maximumAge: 2000, timeout: 20000 }
    )
    // Keep the owner's view fresh even if the device reports few position changes.
    const interval = setInterval(push, SHARE_EVERY_MS)
    return () => {
      navigator.geolocation.clearWatch(watchId)
      clearInterval(interval)
      setGeoState("waiting")
      setMyPosition(null)
    }
  }, [activeIds, shareLocation])

  const geoSupported = typeof navigator !== "undefined" && Boolean(navigator.geolocation)
  const sharingStatus: JobsContextValue["sharingStatus"] = !activeIds
    ? "none"
    : !shareLocation
      ? "paused"
      : !geoSupported
        ? "denied"
        : geoState

  // Every request currently waiting on the provider is a notification — they
  // stay in the bell for as long as they're open (not just when they arrive),
  // so the count always matches what needs attention.
  const notifications: AppNotification[] = (pending ?? []).map((j) => ({
    id: j.id,
    title: "New request nearby",
    body: `${j.request.description}${j.distance_km !== null ? ` · ${j.distance_km < 0.1 ? "on your doorstep" : `${j.distance_km} km away`}` : ""}`,
    href: `/mechanic/jobs/${j.id}`,
    at: new Date(j.offered_at ?? j.created_at).getTime(),
    read: readIds.has(j.id),
  }))

  const markAllRead = useCallback(() => setReadIds(new Set((pending ?? []).map((j) => j.id))), [pending])

  const enableBrowserAlerts = useCallback(async () => {
    if (typeof Notification === "undefined") return
    setBrowserAlerts(await Notification.requestPermission())
  }, [])

  return (
    <JobsContext.Provider
      value={{
        pending,
        active,
        completed,
        refresh,
        notifications,
        markAllRead,
        browserAlerts,
        enableBrowserAlerts,
        shareLocation,
        setShareLocation,
        sharingStatus,
        myPosition,
      }}
    >
      {children}
    </JobsContext.Provider>
  )
}

export function useJobs() {
  const ctx = useContext(JobsContext)
  if (!ctx) throw new Error("useJobs must be used within JobsProvider")
  return ctx
}

// For shared chrome (the top bar) that renders for owners too.
export function useOptionalJobs() {
  return useContext(JobsContext)
}
