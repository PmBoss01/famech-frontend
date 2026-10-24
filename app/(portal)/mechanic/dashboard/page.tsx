"use client"

import { useEffect, useMemo, useState } from "react"
import dynamic from "next/dynamic"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { isAxiosError } from "axios"
import { ArrowRight, BadgeCheck, CheckCircle2, Inbox, Loader2, ShieldCheck, Star, Timer, Wrench } from "lucide-react"

import { ServiceCategoryIcon } from "@/components/icons/ServiceCategoryIcon"
import { ActiveJobCard } from "@/components/cards/ActiveJobCard"
import { JobCard } from "@/components/cards/JobCard"
import { LocationConsentBanner } from "@/components/owner/LocationConsentBanner"
import { useAccount } from "@/components/portal/AccountProvider"
import { NewRequestAlert } from "@/components/mechanics/NewRequestAlert"
import { useJobs } from "@/components/portal/JobsProvider"
import { StatCard } from "@/components/portal/StatCard"
import { TripProgress } from "@/components/portal/TripProgress"
import { VerificationBanner } from "@/components/portal/VerificationBanner"
import { Button } from "@/components/ui/button"
import { updateMe } from "@/lib/auth"
import { distanceKm } from "@/lib/geo"
import { getBalance } from "@/lib/jobs"
import { getMyProfile, listNearbyMechanics } from "@/lib/mechanics"
import { PROVIDER_LABELS } from "@/lib/provider"
import type { CommissionBalance, MechanicProfile, NearbyProvider } from "@/lib/types"

// Leaflet touches `window` at module-load time — client-only, same as the
// other maps.
const ProviderMap = dynamic(() => import("@/components/mechanics/ProviderMap").then((m) => m.ProviderMap), {
  ssr: false,
  loading: () => <div className="h-[55vh] min-h-[360px] w-full animate-pulse bg-secondary" />,
})

export default function MechanicDashboardPage() {
  const router = useRouter()
  const { account, setAccount, refreshAccount, providerCategory } = useAccount()
  const [profile, setProfile] = useState<MechanicProfile | null | undefined>(undefined)
  // Live job lists — polled by JobsProvider, which also raises new-request alerts.
  const { pending, active, completed, refresh: loadJobs, myPosition } = useJobs()
  const [location, setLocation] = useState<{ lat: number; lon: number } | null>(null)
  const [peers, setPeers] = useState<NearbyProvider[]>([])
  const [balance, setBalance] = useState<CommissionBalance | null>(null)

  useEffect(() => {
    getMyProfile()
      .then(setProfile)
      .catch((err) => {
        if (isAxiosError(err) && err.response?.status === 404) setProfile(null)
      })
    getBalance().then(setBalance).catch(() => {})
    // Verification may have changed since the shared account was first loaded
    // (submitted, or approved by an admin) — pick up the latest status.
    refreshAccount()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Mirrors the owner dashboard: the Location toggle in settings records
  // whether the browser actually granted geolocation, so the banner's explicit
  // "Turn on" click is what flips it.
  async function handleLocationGranted() {
    if (account && !account.location_enabled) {
      setAccount(await updateMe({ location_enabled: true }))
    }
  }

  // Customers this provider has accepted: pinned on the map and joined to them by a line.
  const trips = useMemo(
    () =>
      (active ?? []).map((job) => ({
        id: job.id,
        lat: parseFloat(job.request.latitude),
        lon: parseFloat(job.request.longitude),
        name: job.owner_name ?? "Customer",
        avatar: job.owner_avatar,
      })),
    [active]
  )

  // Other providers of the same type working around here, for the map. Hooks
  // must run on every render, so this sits before the early returns below.
  const profileId = profile?.id
  const profileCategory = profile?.service_category
  const profileLat = profile?.latitude
  const profileLon = profile?.longitude
  const peerLat = location?.lat ?? (profileLat ? parseFloat(profileLat) : NaN)
  const peerLon = location?.lon ?? (profileLon ? parseFloat(profileLon) : NaN)
  useEffect(() => {
    if (!profileId || !profileCategory || !Number.isFinite(peerLat) || !Number.isFinite(peerLon)) return
    let cancelled = false
    const load = () =>
      listNearbyMechanics({ latitude: peerLat, longitude: peerLon, service_category: profileCategory, radius_km: 25 })
        .then((all) => {
          if (!cancelled) setPeers(all.filter((p) => p.id !== profileId))
        })
        .catch(() => {})
    load()
    const interval = setInterval(load, 60_000)
    return () => {
      cancelled = true
      clearInterval(interval)
    }
  }, [profileId, profileCategory, peerLat, peerLon])


  if (profile === undefined) {
    return (
      <div className="flex justify-center py-16">
        <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
      </div>
    )
  }

  const category = profile?.service_category ?? providerCategory ?? "mechanic"
  const label = PROVIDER_LABELS[category]

  if (profile === null) {
    const steps = [
      { icon: Wrench, title: "Create your business profile", body: "Name, specialties, base location and how far you travel.", href: "/mechanic/business", cta: "Start here" },
      { icon: ShieldCheck, title: "Verify your identity", body: "Upload your Ghana Card. Reviews take up to 24 hours, 5 working days at most.", href: "/mechanic/verification", cta: null },
      { icon: Inbox, title: "Go available and get requests", body: "Nearby car owners see you on the map and send you jobs.", href: null, cta: null },
    ]
    return (
      <div className="mx-auto max-w-3xl px-5 py-8 sm:px-8">
        <div className="overflow-hidden rounded-2xl border bg-card">
          <div
            className="px-8 py-9 text-center"
            style={{ background: "linear-gradient(135deg, rgba(5,150,105,0.16), rgba(16,185,129,0.04))" }}
          >
            <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-md">
              <ServiceCategoryIcon category={category} className="h-8 w-8" />
            </span>
            <h1 className="mt-4 text-xl font-bold tracking-tight">
              Welcome to FOMEC{account?.first_name ? `, ${account.first_name}` : ""}
            </h1>
            <p className="mx-auto mt-1.5 max-w-md text-sm leading-relaxed text-muted-foreground">
              You&apos;re joining as a {label.toLowerCase()}. Three quick steps and car owners near you can start
              sending you work.
            </p>
            <Button className="mt-5" nativeButton={false} render={<Link href="/mechanic/business" />}>
              Set up my business profile
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>

          <ol className="space-y-0 px-8 py-7">
            {steps.map((step, i) => (
              <li key={step.title} className="flex gap-4">
                <div className="flex flex-col items-center">
                  <span
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${i === 0 ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground"}`}
                  >
                    <step.icon className="h-4 w-4" />
                  </span>
                  {i < steps.length - 1 && <span className="my-1 w-0.5 flex-1 bg-border" />}
                </div>
                <div className="pb-6">
                  <p className="text-sm font-semibold">
                    <span className="mr-1.5 text-muted-foreground">{i + 1}.</span>
                    {step.title}
                  </p>
                  <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">{step.body}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    )
  }

  // Where the provider is: their live position while they're on a job, else the
  // location the browser gave us, else their saved base.
  const baseLat = parseFloat(profile.latitude)
  const baseLon = parseFloat(profile.longitude)
  const originLat = myPosition?.lat ?? location?.lat ?? baseLat
  const originLon = myPosition?.lon ?? location?.lon ?? baseLon
  const hasOrigin = Number.isFinite(originLat) && Number.isFinite(originLon)
  const origin = hasOrigin ? { lat: originLat, lon: originLon } : null
  const firstTrip = trips[0]
  const remainingKm =
    origin && firstTrip ? distanceKm(origin.lat, origin.lon, firstTrip.lat, firstTrip.lon) : null
  const rating = account?.rating_avg ? Number(account.rating_avg).toFixed(1) : "—"

  return (
    <div>
      {account && <VerificationBanner status={account.verification_status} role="mechanic" />}

      <div className="space-y-4 px-6 pt-5">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
            <ServiceCategoryIcon category={category} className="h-5 w-5" />
          </span>
          <div>
            <h1 className="text-lg font-bold leading-tight tracking-tight">{label} dashboard</h1>
            <p className="text-xs text-muted-foreground">
              {profile.business_name ? `${profile.business_name} · ` : ""}Requests from nearby car owners show up here.
            </p>
          </div>
        </div>

        {balance && Number(balance.owed) > 0 && (
          <Link
            href="/mechanic/earnings"
            className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-xs transition-colors hover:border-primary/40 ${balance.blocked ? "border-destructive/30 bg-destructive/5" : "border-amber-500/30 bg-amber-500/10"}`}
          >
            <span className={`font-semibold ${balance.blocked ? "text-destructive" : "text-amber-800 dark:text-amber-300"}`}>
              {balance.blocked
                ? `You owe GHS ${balance.owed} in commission — you can't take new jobs until you settle it`
                : `You owe GHS ${balance.owed} in commission from cash jobs`}
            </span>
            <span className="shrink-0 font-semibold text-primary">Settle →</span>
          </Link>
        )}

        {!profile.payout_ready && (
          <Link
            href="/mechanic/business"
            className="flex items-center justify-between gap-3 rounded-xl border border-dashed bg-card px-4 py-3 text-xs transition-colors hover:border-primary/40"
          >
            <span className="font-medium">
              Add your Mobile Money so owners can pay you in the app — until then, only cash.
            </span>
            <span className="shrink-0 font-semibold text-primary">Add details →</span>
          </Link>
        )}

        <NewRequestAlert jobs={pending ?? []} />

        <Link
          href="/mechanic/profile"
          className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-2.5 text-xs transition-colors hover:border-primary/40 ${profile.is_available && profile.is_open_now ? "border-primary/25 bg-accent/50" : "bg-card"}`}
        >
          <span className="flex items-center gap-2.5 font-semibold">
            <span className="relative flex h-2.5 w-2.5">
              {profile.is_available && profile.is_open_now && (
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-50" />
              )}
              <span
                className={`relative inline-flex h-2.5 w-2.5 rounded-full ${profile.is_available && profile.is_open_now ? "bg-primary" : "bg-muted-foreground/40"}`}
              />
            </span>
            {!profile.is_available
              ? "You're not accepting jobs"
              : profile.use_schedule && !profile.is_open_now
                ? "Closed right now — outside your working hours"
                : "You're available for jobs"}
          </span>
          <span className="font-medium text-primary">Change in Profile &amp; settings</span>
        </Link>

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <StatCard tone="emerald" icon={Inbox} label="Incoming" value={pending ? String(pending.length) : "—"} hint="Waiting for you" />
          <StatCard tone="blue" icon={Timer} label="In progress" value={active ? String(active.length) : "—"} hint="Accepted jobs" />
          <StatCard
            tone="teal"
            icon={CheckCircle2}
            label="Completed"
            value={completed ? String(completed.length) : "—"}
            hint="All time"
          />
          <StatCard
            tone="amber"
            icon={account?.verification_status === "approved" ? BadgeCheck : Star}
            label="Rating"
            value={rating}
            hint={account?.rating_count ? `${account.rating_count} review${account.rating_count === 1 ? "" : "s"}` : "No reviews yet"}
          />
        </div>

        <LocationConsentBanner
          onLocationResolved={(lat, lon) => setLocation({ lat, lon })}
          onGranted={handleLocationGranted}
        />
      </div>

      {active && active.length > 0 && (
        <div className="space-y-3 px-6 pt-5">
          {active.map((job) => (
            <ActiveJobCard key={job.id} job={job} />
          ))}
          {firstTrip && (
            <TripProgress
              jobId={firstTrip.id}
              remainingKm={remainingKm}
              title={`On the way to ${firstTrip.name}`}
            />
          )}
        </div>
      )}

      <div className="mt-5 h-[55vh] min-h-[360px] w-full overflow-hidden border-y">
        <ProviderMap
          category={category}
          origin={origin}
          trips={trips}
          radiusKm={profile.service_radius_km}
          jobs={pending ?? []}
          peers={peers}
          selfAvatar={account?.avatar ?? null}
          selfInitial={account?.username ?? "?"}
          onSelectJob={(job) => router.push(`/mechanic/jobs/${job.id}`)}
        />
      </div>

      <div className="space-y-3 px-6 py-6">
        <div className="flex items-center justify-between">
          <h2 className="text-[15px] font-bold">Incoming requests</h2>
          {pending && pending.length > 0 && (
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-primary text-[11px] font-bold text-primary-foreground">
              {pending.length}
            </span>
          )}
        </div>

        {pending === null && (
          <div className="flex justify-center py-10">
            <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
          </div>
        )}

        {pending?.length === 0 && (
          <p className="rounded-2xl border border-dashed p-6 text-center text-sm text-muted-foreground">
            No pending requests right now. Stay available and they&apos;ll appear here — and on the map.
          </p>
        )}

        {/* One request spans the full width; two or more sit side by side. */}
        <div className={pending && pending.length > 1 ? "grid gap-3 lg:grid-cols-2" : "grid gap-3"}>
          {pending?.map((job) => (
            <JobCard key={job.id} job={job} onUpdate={loadJobs} />
          ))}
        </div>
      </div>
    </div>
  )
}
