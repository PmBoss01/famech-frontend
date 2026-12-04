"use client"

import { useCallback, useEffect, useState } from "react"
import dynamic from "next/dynamic"
import Link from "next/link"
import { useParams, useRouter } from "next/navigation"
import {
  Calendar,
  Car,
  Check,
  CircleCheck,
  CircleX,
  Pencil,
  Trash2,
  Loader2,
  MapPin,
  MessageCircle,
    Navigation,
  Phone,
  Radar,
  RefreshCw,
  SearchX,
  Wrench,
} from "lucide-react"

import { ElapsedTimer } from "@/components/cards/ElapsedTimer"
import { ChatDialog } from "@/components/chat/ChatDialog"
import { JobChat } from "@/components/chat/JobChat"
import { VerifiedBadge } from "@/components/mechanics/VerifiedBadge"
import { OwnerPaymentCard } from "@/components/payments/OwnerPaymentCard"
import { CancelRequestModal } from "@/components/owner/CancelRequestModal"
import { EditRequestModal } from "@/components/owner/EditRequestModal"
import { ConfirmModal } from "@/components/portal/ConfirmModal"
import { TripProgress } from "@/components/portal/TripProgress"
import { useAccount } from "@/components/portal/AccountProvider"
import { TopBar } from "@/components/portal/TopBar"
import { RatePrompt } from "@/components/ratings/RatePrompt"
import { Stars } from "@/components/ratings/Stars"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { useToast } from "@/components/ui/toast"
import { PhotoGallery } from "@/components/ui/photo-gallery"
import { rateJob } from "@/lib/jobs"
import { offerWindow } from "@/lib/offers"
import { formatDistance, formatEta } from "@/lib/geo"
import { formatEtaSeconds, useJobRoute, useRouteProgress } from "@/lib/routes"
import { PROVIDER_LABELS } from "@/lib/provider"
import { cancelRequest, deleteRequest, getRequest, retryRequest, verifyRequestPayment } from "@/lib/requests"
import { statusBadgeClass } from "@/lib/status"
import { cn } from "@/lib/utils"
import type { ServiceRequest } from "@/lib/types"

const LiveTrackingMap = dynamic(() => import("@/components/owner/LiveTrackingMap").then((m) => m.LiveTrackingMap), {
  ssr: false,
  loading: () => <div className="h-full w-full animate-pulse bg-secondary" />,
})

// Provider pin colours as the car owner sees them (their own pin is green).
const PROVIDER_PIN_COLOR = { mechanic: "#E11D48", vulcanizer: "#D97706", towing: "#2563EB" } as const

function distanceKm(lat1: number, lon1: number, lat2: number, lon2: number) {
  const rad = (d: number) => (d * Math.PI) / 180
  const a =
    Math.sin(rad(lat2 - lat1) / 2) ** 2 +
    Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(rad(lon2 - lon1) / 2) ** 2
  return 6371 * 2 * Math.asin(Math.sqrt(a))
}

function timeAgo(iso: string, now: number) {
  const mins = Math.max(0, Math.round((now - new Date(iso).getTime()) / 60000))
  if (mins < 1) return "just now"
  if (mins < 60) return `${mins} min ago`
  const hours = Math.round(mins / 60)
  if (hours < 24) return `${hours} hour${hours === 1 ? "" : "s"} ago`
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short" })
}

type StepState = "done" | "active" | "todo"

function Stepper({ steps }: { steps: { label: string; state: StepState }[] }) {
  return (
    <ol className="flex items-start">
      {steps.map((step, i) => (
        <li key={step.label} className="relative flex flex-1 flex-col items-center text-center">
          {i > 0 && (
            <span
              className={cn(
                "absolute right-1/2 top-[15px] h-0.5 w-full -translate-y-1/2",
                steps[i - 1].state === "done" && step.state !== "todo" ? "bg-primary" : "bg-border"
              )}
            />
          )}
          <span
            className={cn(
              "relative z-10 flex h-8 w-8 items-center justify-center rounded-full border-2 text-xs font-bold",
              step.state === "done" && "border-primary bg-primary text-primary-foreground",
              step.state === "active" && "famech-warning-pulse border-primary bg-accent text-primary",
              step.state === "todo" && "border-border bg-card text-muted-foreground"
            )}
          >
            {step.state === "done" ? <Check className="h-4 w-4" /> : i + 1}
          </span>
          <span
            className={cn(
              "mt-2 px-1 text-[11px] leading-tight",
              step.state === "todo" ? "text-muted-foreground" : "font-semibold"
            )}
          >
            {step.label}
          </span>
        </li>
      ))}
    </ol>
  )
}

function Avatar({ src, name, size = 40 }: { src: string | null; name: string; size?: number }) {
  return (
    <span
      className="flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-accent font-bold text-accent-foreground"
      style={{ width: size, height: size, fontSize: size * 0.4 }}
    >
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="" className="h-full w-full object-cover" />
      ) : (
        name[0]?.toUpperCase()
      )}
    </span>
  )
}

export default function RequestDetailPage() {
  const { id } = useParams<{ id: string }>()
  const { account } = useAccount()
  const toast = useToast()
  const router = useRouter()
  const [editing, setEditing] = useState(false)
  const [chatOpen, setChatOpen] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [request, setRequest] = useState<ServiceRequest | null>(null)
  const [refreshing, setRefreshing] = useState(false)
  const [notFound, setNotFound] = useState(false)
  const [retrying, setRetrying] = useState(false)
  const [cancelling, setCancelling] = useState(false)
  const [now, setNow] = useState(() => Date.now())

  const refresh = useCallback(async () => {
    try {
      setRequest(await getRequest(id))
    } catch {
      // Most likely cause: this browser is now signed in as a different
      // account than the one that owns this request — stop polling a dead
      // endpoint rather than retry forever with no feedback.
      setNotFound(true)
    }
  }, [id])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    refresh()
  }, [refresh])

  // Paystack sends the owner back with ?reference=… — confirm the payment, then tidy the URL.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const reference = params.get("reference") ?? params.get("trxref")
    if (!reference) return
    verifyRequestPayment(id, reference)
      .then((r) => {
        setRequest(r)
        if (r.jobs.some((j) => j.payment_state === "paid")) {
          toast.success("Payment received", "Thank you — the provider has been paid.")
        } else {
          toast.info("Payment not confirmed yet", "If you were charged, it will show here shortly.")
        }
      })
      .catch(() => toast.error("Couldn't confirm your payment", "Refresh this page in a moment."))
      .finally(() => window.history.replaceState(null, "", window.location.pathname))
  }, [id, toast])

  useEffect(() => {
    if ((request?.status !== "pending" && request?.status !== "accepted") || notFound) return
    // Pending: waiting on a provider. Accepted: following their live position.
    const interval = setInterval(refresh, request.status === "accepted" ? 4000 : 10000)
    return () => clearInterval(interval)
  }, [request?.status, notFound, refresh])

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 5000)
    return () => clearInterval(t)
  }, [])

  // The road route from the provider to the car (hooks sit above the early
  // returns below). Null when the server has no routing, in which case the
  // straight-line figures further down are used instead.
  const trackedJob = request?.jobs.find((job) => job.status === "accepted") ?? null
  const trackedAt =
    trackedJob?.mechanic_latitude && trackedJob.mechanic_longitude
      ? { lat: parseFloat(trackedJob.mechanic_latitude), lon: parseFloat(trackedJob.mechanic_longitude) }
      : null
  const route = useJobRoute(trackedJob?.id ?? null, trackedAt !== null)
  const routeProgress = useRouteProgress(route, trackedAt)

  async function handleRetry() {
    setRetrying(true)
    try {
      setRequest(await retryRequest(id))
      toast.success("Searching again", "We've sent your request back out to providers nearby.")
    } catch {
      toast.error("Couldn't search again", "Please try again in a moment.")
    } finally {
      setRetrying(false)
    }
  }

  async function handleRefresh() {
    setRefreshing(true)
    await refresh()
    setRefreshing(false)
  }

  async function handleDelete() {
    try {
      await deleteRequest(id)
      toast.success("Request deleted", "It's been removed from your requests.")
      router.push("/owner/requests")
    } catch {
      toast.error("Couldn't delete this request", "Please try again.")
      setDeleting(false)
    }
  }

  async function handleCancel(reason: string) {
    setRequest(await cancelRequest(id, reason))
    setCancelling(false)
    toast.info("Request cancelled", "Providers have been told you no longer need help.")
  }

  if (notFound) {
    return (
      <div className="mx-auto max-w-5xl space-y-6 px-5 pb-8 pt-8 sm:px-8">
        <TopBar title="Request" />
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed bg-card py-16 text-center">
          <p className="max-w-sm text-sm text-muted-foreground">
            This request isn&apos;t available on the current account — it may belong to a different account signed
            in earlier.
          </p>
          <Button size="sm" nativeButton={false} render={<Link href="/owner/dashboard" />}>
            Back to dashboard
          </Button>
        </div>
      </div>
    )
  }

  if (!request) {
    return (
      <div className="flex justify-center py-24">
        <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
      </div>
    )
  }

  const categoryLabel = PROVIDER_LABELS[request.service_category]
  const completedJob = request.jobs.find((job) => job.status === "completed")
  const activeJob = request.jobs.find((job) => job.status === "accepted")
  const chatJob = activeJob ?? completedJob
  const isOpen = request.status === "pending" || request.status === "accepted"
  // What the badge says: "pending" is only true while someone is actually being
  // asked — once every provider has lapsed or declined it's no longer ongoing.
  const displayStatus =
    request.status === "pending" ? (request.search_state === "exhausted" ? "expired" : "searching") : request.status
  const exhausted = request.status === "pending" && request.search_state === "exhausted"
  const isCancelled = request.status === "cancelled"
  const isCompleted = request.status === "completed"

  const reqLat = parseFloat(request.latitude)
  const reqLon = parseFloat(request.longitude)
  const provLat = activeJob?.mechanic_latitude ? parseFloat(activeJob.mechanic_latitude) : null
  const provLon = activeJob?.mechanic_longitude ? parseFloat(activeJob.mechanic_longitude) : null
  const tracking = provLat !== null && provLon !== null
  // Along the road when we have a route, otherwise as the crow flies.
  const remainingKm = routeProgress
    ? routeProgress.remainingMeters / 1000
    : tracking
      ? distanceKm(provLat, provLon, reqLat, reqLon)
      : null
  const etaLabel =
    routeProgress
      ? formatEtaSeconds(routeProgress.remainingSeconds, routeProgress.remainingMeters)
      : remainingKm !== null
        ? formatEta(remainingKm)
        : null
  const updatedAgo = activeJob?.mechanic_location_at
    ? Math.max(0, Math.round((now - new Date(activeJob.mechanic_location_at).getTime()) / 1000))
    : null

  const steps: { label: string; state: StepState }[] = [
    { label: "Request sent", state: "done" },
    {
      label: exhausted ? "No provider responded" : request.status === "pending" ? "Finding a provider" : "Provider accepted",
      state: exhausted ? "todo" : request.status === "pending" ? "active" : "done",
    },
    {
      label: "On the way",
      state: isCompleted ? "done" : activeJob ? "active" : "todo",
    },
    { label: "Completed", state: isCompleted ? "done" : "todo" },
  ]

  const askedCount = request.jobs.length
  const searchWindow = offerWindow(request.jobs, request.created_at)
  const photos = request.photo_urls?.length ? request.photo_urls : request.photo ? [request.photo] : []
  const vehicle = [request.vehicle_year, request.vehicle_make, request.vehicle_model].filter(Boolean).join(" ")

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-5 pb-10 pt-8 sm:px-8">
      <TopBar title="Request" />

      {/* Header */}
      <div className="rounded-2xl border bg-card px-7 py-7 sm:px-9">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <Badge className={statusBadgeClass(displayStatus)}>{displayStatus}</Badge>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-accent px-2.5 py-0.5 text-[11px] font-semibold text-accent-foreground">
                <Wrench className="h-3 w-3" />
                {categoryLabel}
              </span>
              <span className="text-[11px] text-muted-foreground">#{request.id.slice(0, 8)}</span>
            </div>
            <h1 className="mt-4 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Report</h1>
            <p className="mt-1.5 whitespace-pre-line text-sm font-normal leading-relaxed text-foreground">
              {request.description}
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
              {request.location_landmark && (
                <span className="flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5" />
                  {request.location_landmark}
                </span>
              )}
              <span className="flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5" />
                Sent {timeAgo(request.created_at, now)}
              </span>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {chatJob && (
              <Button size="sm" onClick={() => setChatOpen(true)}>
                <MessageCircle className="h-4 w-4" />
                Chat
              </Button>
            )}
            {isOpen && (
              <Button variant="outline" size="sm" onClick={() => setEditing(true)}>
                <Pencil className="h-4 w-4" />
                Edit
              </Button>
            )}
            {/* An ongoing request is cancelled (with a reason); one nobody took, or
                one already cancelled, is simply deleted from the list. */}
            {isOpen && !exhausted && (
              <Button
                variant="outline"
                size="sm"
                className="hover:border-destructive/40 hover:bg-destructive/5 hover:text-destructive"
                onClick={() => setCancelling(true)}
              >
                <CircleX className="h-4 w-4" />
                Cancel request
              </Button>
            )}
            {(exhausted || isCancelled) && (
              <Button
                variant="outline"
                size="sm"
                className="hover:border-destructive/40 hover:bg-destructive/5 hover:text-destructive"
                onClick={() => setDeleting(true)}
              >
                <Trash2 className="h-4 w-4" />
                Delete request
              </Button>
            )}
          </div>
        </div>

        {!isCancelled && (
          <div className="mt-8">
            <Stepper steps={steps} />
          </div>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        {/* ---- Main column ---- */}
        <div className="space-y-6 lg:col-span-3">
          {isCancelled && (
            <div className="flex items-start gap-3 rounded-2xl border border-destructive/25 bg-destructive/5 px-6 py-5">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-destructive/10 text-destructive">
                <CircleX className="h-5 w-5" />
              </span>
              <div>
                <p className="text-sm font-bold">You cancelled this request</p>
                {request.cancel_reason && (
                  <p className="mt-0.5 text-sm text-muted-foreground">Reason: {request.cancel_reason}</p>
                )}
                <Button size="sm" className="mt-3" nativeButton={false} render={<Link href="/owner/requests/new" />}>
                  Make a new request
                </Button>
              </div>
            </div>
          )}

          {isCompleted && (
            <div
              className="flex items-center gap-4 rounded-2xl px-6 py-5 text-white"
              style={{ background: "linear-gradient(135deg, #047857 0%, #059669 60%, #34D399 130%)" }}
            >
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/20">
                <CircleCheck className="h-6 w-6" />
              </span>
              <div>
                <p className="text-sm font-bold">Job completed</p>
                <p className="text-xs text-white/85">Glad we could help. Don&apos;t forget to rate your provider below.</p>
              </div>
            </div>
          )}

          {/* Searching */}
          {request.status === "pending" && request.search_state === "searching" && (
            <div className="rounded-2xl border bg-card px-7 py-9 text-center">
              <div className="relative mx-auto flex h-24 w-24 items-center justify-center">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary/20" />
                <span className="absolute inline-flex h-16 w-16 animate-ping rounded-full bg-primary/25 [animation-delay:300ms]" />
                <span className="relative flex h-14 w-14 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-md">
                  <Radar className="h-6 w-6" />
                </span>
              </div>
              <h2 className="mt-5 text-base font-bold">Contacting nearby {categoryLabel.toLowerCase()}s…</h2>
              <div className="mt-3 flex justify-center">
                {searchWindow && <ElapsedTimer since={searchWindow.since} until={searchWindow.until} label="searching" />}
              </div>
              <p className="mx-auto mt-1 max-w-sm text-xs leading-relaxed text-muted-foreground">
                {askedCount > 0
                  ? `Your request is with ${askedCount} provider${askedCount === 1 ? "" : "s"} nearby, who are reading it now. The first to accept gets the job, and you'll see it here straight away.`
                  : "We're lining up the closest providers. This page updates by itself."}
              </p>
            </div>
          )}

          {/* Nobody accepted */}
          {request.search_state === "exhausted" && (
            <div className="flex flex-col items-center gap-3 rounded-2xl border border-amber-500/30 bg-amber-500/10 px-6 py-8 text-center">
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-amber-500/20 text-amber-600 dark:text-amber-400">
                <SearchX className="h-5 w-5" />
              </span>
              <div>
                <p className="text-sm font-bold">No provider has accepted yet</p>
                <p className="mx-auto mt-1 max-w-sm text-xs text-muted-foreground">
                  {request.jobs.length === 0
                    ? "There's nobody available within range right now."
                    : "Everyone nearby was busy or didn't respond in time."}{" "}
                  You can search again.
                </p>
              </div>
              <Button size="sm" onClick={handleRetry} disabled={retrying}>
                {retrying ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
                Search again
              </Button>
            </div>
          )}

          {/* On the way */}
          {activeJob && (
            <div className="overflow-hidden rounded-2xl border bg-card">
              <div className="flex flex-wrap items-center justify-between gap-4 px-6 py-5">
                <div className="flex min-w-0 items-center gap-3.5">
                  <Avatar src={activeJob.mechanic_avatar} name={activeJob.mechanic_name} size={48} />
                  <div className="min-w-0">
                    <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wide text-primary">
                      <span className="relative flex h-2 w-2">
                        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-60" />
                        <span className="relative inline-flex h-2 w-2 rounded-full bg-primary" />
                      </span>
                      {tracking ? "On the way" : "Accepted"}
                    </p>
                    <p className="truncate text-sm font-semibold">{activeJob.mechanic_name}</p>
                    <p className="text-xs text-muted-foreground">
                      {tracking && remainingKm !== null
                        ? `${etaLabel} away · ${formatDistance(remainingKm)}`
                        : "Waiting for them to start sharing their location…"}
                      {updatedAgo !== null &&
                        tracking &&
                        ` · updated ${updatedAgo < 60 ? `${updatedAgo}s` : `${Math.round(updatedAgo / 60)}m`} ago`}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  {activeJob.price && (
                    <span className="text-right">
                      <span className="block text-[11px] text-muted-foreground">Quoted price</span>
                      <span className="block text-lg font-bold">GHS {activeJob.price}</span>
                    </span>
                  )}
                  {activeJob.mechanic_phone && (
                    <Button
                      size="sm"
                      variant="outline"
                      nativeButton={false}
                      render={<a href={`tel:${activeJob.mechanic_phone}`} />}
                    >
                      <Phone className="h-4 w-4" />
                      Call
                    </Button>
                  )}
                </div>
              </div>
              {tracking && (
                <div className="border-t px-5 pb-4 pt-4">
                  <TripProgress
                    jobId={activeJob.id}
                    remainingKm={remainingKm}
                    etaLabel={routeProgress ? (etaLabel ?? undefined) : undefined}
                    title={`${activeJob.mechanic_name} is on the way`}
                    className="border-0 px-0 py-0"
                  />
                </div>
              )}
              <div className="h-72 border-t">
                <LiveTrackingMap
                  route={route}
                  providerColor={PROVIDER_PIN_COLOR[request.service_category]}
                  owner={{ lat: reqLat, lon: reqLon }}
                  ownerAvatar={account?.avatar ?? null}
                  ownerInitial={account?.username ?? "?"}
                  provider={
                    tracking
                      ? { lat: provLat, lon: provLon, name: activeJob.mechanic_name, avatar: activeJob.mechanic_avatar }
                      : null
                  }
                />
              </div>
              {!tracking && (
                <p className="flex items-center gap-1.5 border-t px-6 py-2.5 text-xs text-muted-foreground">
                  <Navigation className="h-3.5 w-3.5" />
                  Your pin is shown. Theirs appears here as soon as they head your way.
                </p>
              )}
            </div>
          )}

          {/* Providers asked */}
          {request.jobs.length > 0 && (
            <div className="rounded-2xl border bg-card px-6 py-6">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-sm font-bold">Providers asked</h2>
                {isOpen && (
                  <Button variant="ghost" size="sm" onClick={handleRefresh} disabled={refreshing}>
                    <RefreshCw className={refreshing ? "h-3.5 w-3.5 animate-spin" : "h-3.5 w-3.5"} />
                    Refresh
                  </Button>
                )}
              </div>
              <ul className="space-y-2.5">
                {request.jobs.map((job) => (
                  <li key={job.id} className="flex items-center gap-3 rounded-xl border px-4 py-3">
                    <Avatar src={job.mechanic_avatar} name={job.mechanic_name} />
                    <div className="min-w-0 flex-1">
                      <span className="flex items-center gap-1.5 text-sm font-semibold">
                        <span className="truncate">{job.mechanic_name}</span>
                        {job.mechanic_verified && <VerifiedBadge />}
                      </span>
                      <Stars
                        value={job.mechanic_rating_avg ? Number(job.mechanic_rating_avg) : null}
                        count={job.mechanic_rating_count}
                      />
                    </div>
                    {(job.status === "accepted" || job.status === "completed") && (
                      <Button size="sm" variant="outline" onClick={() => setChatOpen(true)} aria-label={`Chat with ${job.mechanic_name}`}>
                        <MessageCircle className="h-4 w-4" />
                        Chat
                      </Button>
                    )}
                    <div className="flex flex-col items-end gap-1">
                      <Badge className={statusBadgeClass(job.status)}>{job.status}</Badge>
                      {job.price && <span className="text-xs font-semibold">GHS {job.price}</span>}
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {completedJob && (
            <OwnerPaymentCard requestId={request.id} job={completedJob} onUpdated={setRequest} />
          )}

          {chatJob && (
            <JobChat jobId={chatJob.id} readOnly={chatJob.status === "completed"} otherName={chatJob.mechanic_name} />
          )}

          {completedJob && !completedJob.rated_by_me && (
            <RatePrompt
              title="Rate this provider"
              onSubmit={async (score, comment) => {
                await rateJob(completedJob.id, { score, comment })
                await refresh()
              }}
            />
          )}
        </div>

        {/* ---- Side column ---- */}
        <div className="space-y-6 lg:col-span-2">
          <div className="rounded-2xl border bg-card px-6 py-6">
            <h2 className="text-sm font-bold">Request details</h2>

            {photos.length > 0 && <PhotoGallery urls={photos} className="mt-4" />}

            {request.audio && (
              <div className="mt-4">
                <p className="mb-1.5 text-xs font-medium text-muted-foreground">Voice note</p>
                <audio controls src={request.audio} className="h-10 w-full" />
              </div>
            )}

            <dl className="mt-4 space-y-3 text-sm">
              {vehicle && (
                <div className="flex items-start gap-2.5">
                  <Car className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                  <div>
                    <dt className="text-xs text-muted-foreground">Vehicle</dt>
                    <dd className="font-medium">{vehicle}</dd>
                  </div>
                </div>
              )}
              <div className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                <div>
                  <dt className="text-xs text-muted-foreground">Location</dt>
                  <dd className="font-medium">{request.location_landmark || `${request.latitude}, ${request.longitude}`}</dd>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                <div>
                  <dt className="text-xs text-muted-foreground">Sent</dt>
                  <dd className="font-medium">
                    {new Date(request.created_at).toLocaleString("en-GB", {
                      day: "numeric",
                      month: "short",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </dd>
                </div>
              </div>
            </dl>
          </div>

          {!activeJob && (
            <div className="overflow-hidden rounded-2xl border bg-card">
              <div className="h-56">
                <LiveTrackingMap
                  owner={{ lat: reqLat, lon: reqLon }}
                  ownerAvatar={account?.avatar ?? null}
                  ownerInitial={account?.username ?? "?"}
                  provider={null}
                />
              </div>
              <p className="flex items-center gap-1.5 border-t px-5 py-2.5 text-xs text-muted-foreground">
                <MapPin className="h-3.5 w-3.5" />
                Where you asked for help
              </p>
            </div>
          )}
        </div>
      </div>

      {editing && (
        <EditRequestModal
          open
          onClose={() => setEditing(false)}
          request={request}
          providerAccepted={Boolean(activeJob)}
          onSaved={setRequest}
        />
      )}

      {chatJob && (
        <ChatDialog
          open={chatOpen}
          onClose={() => setChatOpen(false)}
          jobId={chatJob.id}
          otherName={chatJob.mechanic_name}
          readOnly={chatJob.status === "completed"}
        />
      )}

      <ConfirmModal
        open={deleting}
        onClose={() => setDeleting(false)}
        onConfirm={handleDelete}
        title="Delete this request?"
        body="It will be removed from your requests. This can't be undone."
        confirmLabel="Delete"
      />

      <CancelRequestModal
        open={cancelling}
        onClose={() => setCancelling(false)}
        onConfirm={handleCancel}
        providerAccepted={Boolean(activeJob)}
      />
    </div>
  )
}
