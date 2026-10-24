"use client"

import { useEffect, useState } from "react"
import dynamic from "next/dynamic"
import Link from "next/link"
import { Car, CheckCircle2, ClipboardList, MapPinned, Clock, Search, ShieldAlert, ShieldCheck, Timer } from "lucide-react"

import { LocationConsentBanner } from "@/components/owner/LocationConsentBanner"
import { ReportIssueButton } from "@/components/owner/ReportIssueButton"
import { RequestCard } from "@/components/cards/RequestCard"
import { ChatDialog } from "@/components/chat/ChatDialog"
import { StatCard } from "@/components/portal/StatCard"
import { TripProgress } from "@/components/portal/TripProgress"
import { VerificationBanner } from "@/components/portal/VerificationBanner"
import { ServiceTypeSelector } from "@/components/owner/ServiceTypeSelector"
import { me, updateMe } from "@/lib/auth"
import { distanceKm } from "@/lib/geo"
import { listMyRequests } from "@/lib/requests"
import type { ServiceCategory, ServiceRequest, User } from "@/lib/types"

// Leaflet touches `window` at module-load time, which crashes server-side
// rendering — load it client-only, same pattern as the marketing map.
const OwnerMap = dynamic(() => import("@/components/owner/OwnerMap").then((m) => m.OwnerMap), {
  ssr: false,
  loading: () => <div className="h-[70vh] min-h-[420px] w-full animate-pulse bg-secondary" />,
})

export default function OwnerDashboardPage() {
  const [account, setAccount] = useState<User | null>(null)
  const [category, setCategory] = useState<ServiceCategory>("mechanic")
  const [location, setLocation] = useState<{ lat: number; lon: number } | null>(null)
  const [searchQuery, setSearchQuery] = useState("")
  const [chat, setChat] = useState<{ jobId: string; name: string } | null>(null)
  const [requests, setRequests] = useState<ServiceRequest[] | null>(null)

  // Is a provider already on the way? (decides how often we refresh below)
  const onTheWay = (requests ?? []).some((r) => r.status === "accepted")

  useEffect(() => {
    me().then(setAccount)
    const loadRequests = () =>
      listMyRequests()
        .then(setRequests)
        .catch(() => setRequests((prev) => prev ?? []))
    loadRequests()
    // Keep the active-request card live (status, who's being asked, countdown).
    // Every 4s while a provider is on the way so their movement looks live.
    const interval = setInterval(() => {
      if (document.visibilityState === "visible") loadRequests()
    }, onTheWay ? 4000 : 8000)
    return () => clearInterval(interval)
  }, [onTheWay])

  // The Location toggle in Profile & settings is our record of whether the
  // browser has actually granted geolocation — not a separate preference —
  // so the moment the banner's "Turn on" button confirms that, this is what
  // updates it, keeping the two in sync instead of showing an account-level
  // "on" next to a banner still asking to turn it on.
  async function handleLocationGranted() {
    if (account && !account.location_enabled) {
      setAccount(await updateMe({ location_enabled: true }))
    }
  }

  // Live only: accepted, or pending with a provider still being asked. A
  // request nobody answered in time (expired) isn't live, so it stays off here.
  // An accepted request whose provider is sharing their location: shown on the
  // map as a live trip, with time left.
  const tripRequest = (requests ?? []).find(
    (r) => r.status === "accepted" && r.jobs.some((j) => j.status === "accepted" && j.mechanic_latitude)
  )
  const tripJob = tripRequest?.jobs.find((j) => j.status === "accepted")
  const PIN_COLORS = { mechanic: "#E11D48", vulcanizer: "#D97706", towing: "#2563EB" } as const
  const trip =
    tripRequest && tripJob?.mechanic_latitude && tripJob.mechanic_longitude
      ? {
          provider: {
            lat: parseFloat(tripJob.mechanic_latitude),
            lon: parseFloat(tripJob.mechanic_longitude),
            name: tripJob.mechanic_name,
            avatar: tripJob.mechanic_avatar,
            color: PIN_COLORS[tripRequest.service_category],
            profileId: tripJob.mechanic_profile_id,
          },
          dest: { lat: parseFloat(tripRequest.latitude), lon: parseFloat(tripRequest.longitude) },
        }
      : null

  const activeRequests = (requests ?? [])
    .filter((r) => r.status === "accepted" || (r.status === "pending" && r.search_state === "searching"))
    .slice(0, 2)

  return (
    <div>
      {account && <VerificationBanner status={account.verification_status} role="owner" />}

      <div className="space-y-3 px-6 pt-5">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
            <Car className="h-5 w-5" />
          </span>
          <div>
            <h1 className="text-lg font-bold leading-tight tracking-tight">Car owner dashboard</h1>
            <p className="text-xs text-muted-foreground">Find and request help from verified providers near you.</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <ServiceTypeSelector value={category} onChange={setCategory} />
          <div className="flex items-center gap-2">
            <div className="flex w-[280px] items-center gap-1.5 rounded-xl border px-3 py-2 text-xs focus-within:ring-2 focus-within:ring-ring/50">
              <Search className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
              <input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by name"
                className="w-full bg-transparent outline-none placeholder:text-muted-foreground"
              />
            </div>
            <ReportIssueButton category={category} />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <StatCard
            tone="emerald"
            icon={ClipboardList}
            label="Requests"
            value={requests ? String(requests.length) : "—"}
            hint="All time"
          />
          <StatCard
            tone="blue"
            icon={Timer}
            label="Active"
            value={requests ? String(requests.filter((r) => r.status === "pending" || r.status === "accepted").length) : "—"}
            hint="Waiting or on the way"
          />
          <StatCard
            tone="teal"
            icon={CheckCircle2}
            label="Completed"
            value={requests ? String(requests.filter((r) => r.status === "completed").length) : "—"}
            hint="Fixed"
          />
          <Link href="/owner/verification" className="block">
            <StatCard
              tone={account?.verification_status === "approved" ? "emerald" : "amber"}
              icon={
                account?.verification_status === "approved"
                  ? ShieldCheck
                  : account?.verification_status === "pending"
                    ? Clock
                    : ShieldAlert
              }
              label="Identity"
              value={
                !account
                  ? "—"
                  : {
                      approved: "Verified",
                      pending: "In review",
                      rejected: "Rejected",
                      unverified: "Not verified",
                    }[account.verification_status]
              }
              hint={
                account?.verification_status === "approved"
                  ? "You can request help"
                  : account?.verification_status === "pending"
                    ? "Usually within 24 hours"
                    : "Tap to verify"
              }
            />
          </Link>
        </div>

        <LocationConsentBanner
          onLocationResolved={(lat, lon) => setLocation({ lat, lon })}
          onGranted={handleLocationGranted}
        />
      </div>

      {tripJob && trip && (
        <div className="px-6 pt-5">
          <TripProgress
            jobId={tripJob.id}
            remainingKm={distanceKm(trip.provider.lat, trip.provider.lon, trip.dest.lat, trip.dest.lon)}
            title={`${tripJob.mechanic_name} is on the way`}
          />
        </div>
      )}

      {/* Full-bleed — spans the entire main content width, edge to edge. */}
      <div className="mt-5">
        <OwnerMap
          serviceCategory={category}
          location={location}
          searchQuery={searchQuery}
          ownerAvatar={account?.avatar ?? null}
          ownerInitial={account?.username ?? "?"}
          trip={trip}
        />
      </div>

      <div className="px-6 py-6">
        {activeRequests.length > 0 ? (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold">Your active request{activeRequests.length > 1 ? "s" : ""}</h2>
              <Link href="/owner/requests" className="text-xs font-semibold text-primary hover:underline">
                See all
              </Link>
            </div>
            {activeRequests.map((request) => (
              <RequestCard
                key={request.id}
                request={request}
                onExpire={() => listMyRequests().then(setRequests)}
                onChat={(jobId, name) => setChat({ jobId, name })}
              />
            ))}
          </div>
        ) : (
          <div className="flex items-start gap-3 rounded-2xl border border-dashed p-4">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent text-accent-foreground">
              <MapPinned className="h-4.5 w-4.5" />
            </span>
            <div>
              <p className="text-sm font-semibold">Live tracking</p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Once a provider accepts your request, you&apos;ll see them moving toward you here and can chat with
                them.
              </p>
            </div>
          </div>
        )}
      </div>
      {chat && <ChatDialog open onClose={() => setChat(null)} jobId={chat.jobId} otherName={chat.name} />}
    </div>
  )
}
