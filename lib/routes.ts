import { useEffect, useMemo, useState } from "react"
import { isAxiosError } from "axios"

import { api } from "@/lib/api"
import {
  buildPath,
  decodePolyline,
  snapToPath,
  type LatLon,
  type RoutePath,
} from "@/lib/route-geometry"

export interface JobRoute {
  polyline: string
  /** Decimal places the polyline is encoded to (5, or 6 for Valhalla). */
  polyline_precision: number
  duration_seconds: number
  distance_meters: number
  origin: { latitude: number; longitude: number }
  destination: { latitude: number; longitude: number }
}

export async function getJobRoute(jobId: string) {
  const { data } = await api.get<JobRoute>(`/requests/jobs/${jobId}/route/`)
  return data
}

const POLL_MS = 12000

/** The road route for an accepted job, checked every few seconds (the server
 * only plans a new one when the provider leaves the road or it gets old). `null`
 * until there is one — and for good if the server has road routing switched
 * off (503), so callers fall back to the straight-line view. */
export function useJobRoute(jobId: string | null, enabled: boolean) {
  const [route, setRoute] = useState<JobRoute | null>(null)

  useEffect(() => {
    if (!jobId || !enabled) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setRoute(null)
      return
    }
    let cancelled = false
    let timer: ReturnType<typeof setTimeout> | undefined

    async function load() {
      try {
        const next = await getJobRoute(jobId!)
        if (!cancelled) setRoute(next)
      } catch (err) {
        // 503: routing isn't available — stop asking. Anything else (no
        // location yet, a blip): keep the last route and try again.
        if (isAxiosError(err) && err.response?.status === 503) return
      }
      if (!cancelled) timer = setTimeout(load, POLL_MS)
    }
    load()
    return () => {
      cancelled = true
      if (timer) clearTimeout(timer)
    }
  }, [jobId, enabled])

  return route
}

export interface RouteProgress {
  path: RoutePath
  /** Metres left along the road from where the provider is now. */
  remainingMeters: number
  /** Seconds left, from the route's own traffic-aware time scaled to what's left. */
  remainingSeconds: number
  /** How far the provider is from the planned road. */
  offRouteMeters: number
}

/** Where the provider is on the route, and how much of it is left. */
export function useRouteProgress(route: JobRoute | null, provider: LatLon | null): RouteProgress | null {
  const path = useMemo(() => (route ? buildPath(decodePolyline(route.polyline, route.polyline_precision)) : null), [route])
  // Primitives, so a caller passing a fresh object each render doesn't re-run this.
  const lat = provider?.lat ?? null
  const lon = provider?.lon ?? null

  return useMemo(() => {
    if (!route || !path || lat === null || lon === null || path.totalMeters === 0) return null
    const snapped = snapToPath(path, { lat, lon })
    const remainingMeters = Math.max(0, path.totalMeters - snapped.distance)
    return {
      path,
      remainingMeters,
      remainingSeconds: Math.round(route.duration_seconds * (remainingMeters / path.totalMeters)),
      offRouteMeters: snapped.offRouteMeters,
    }
  }, [route, path, lat, lon])
}

/** "4 min", "45 sec", "Arrived" — from seconds the road route gave us. */
export function formatEtaSeconds(seconds: number, remainingMeters: number) {
  if (remainingMeters < 50) return "Arrived"
  if (seconds < 60) return `${Math.max(10, Math.round(seconds / 5) * 5)} sec`
  const minutes = Math.round(seconds / 60)
  return minutes === 1 ? "1 min" : `${minutes} min`
}
