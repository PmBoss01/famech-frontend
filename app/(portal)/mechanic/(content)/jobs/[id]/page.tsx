"use client"

import { useEffect, useState } from "react"
import dynamic from "next/dynamic"
import Link from "next/link"
import { useParams, useRouter } from "next/navigation"
import { Calendar, Car, Check, Clock, Info, Loader2, MapPin, MessageCircle, Mic, Navigation, Pencil, Phone, TriangleAlert, X } from "lucide-react"

import { ElapsedTimer } from "@/components/cards/ElapsedTimer"
import { JobChat } from "@/components/chat/JobChat"
import { FinishJobCard } from "@/components/payments/FinishJobCard"
import { ProviderPaymentStatus } from "@/components/payments/ProviderPaymentStatus"
import { useAccount } from "@/components/portal/AccountProvider"
import { useJobs } from "@/components/portal/JobsProvider"
import { TripProgress } from "@/components/portal/TripProgress"
import { ConfirmModal } from "@/components/portal/ConfirmModal"
import { TopBar } from "@/components/portal/TopBar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { PhotoGallery } from "@/components/ui/photo-gallery"
import { useToast } from "@/components/ui/toast"
import { distanceKm, formatEta } from "@/lib/geo"
import { formatEtaSeconds, useJobRoute, useRouteProgress } from "@/lib/routes"
import { acceptJob, declineJob, finishJob, getJob } from "@/lib/jobs"
import { getMyProfile } from "@/lib/mechanics"
import { PROVIDER_LABELS } from "@/lib/provider"
import { statusBadgeClass } from "@/lib/status"
import { isAxiosError } from "axios"

import type { Job } from "@/lib/types"

const LiveTrackingMap = dynamic(() => import("@/components/owner/LiveTrackingMap").then((m) => m.LiveTrackingMap), {
  ssr: false,
  loading: () => <div className="h-full w-full animate-pulse bg-secondary" />,
})

// Rough drive time at an average urban speed — straight-line, so labelled approximate.
const AVG_SPEED_KMH = 25

function timeAgo(iso: string) {
  const mins = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000))
  if (mins < 1) return "just now"
  if (mins < 60) return `${mins} min ago`
  const hours = Math.round(mins / 60)
  if (hours < 24) return `${hours} hr ago`
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short" })
}

function Fact({ icon: Icon, label, value, sub }: { icon: typeof Clock; label: string; value: string; sub?: string }) {
  return (
    <div className="rounded-xl border bg-background/60 px-4 py-3">
      <p className="flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
        <Icon className="h-3.5 w-3.5" />
        {label}
      </p>
      <p className="mt-1 text-base font-bold leading-tight">{value}</p>
      {sub && <p className="text-[11px] text-muted-foreground">{sub}</p>}
    </div>
  )
}

export default function JobDetailPage() {
  const { id } = useParams<{ id: string }>()
  const router = useRouter()
  const toast = useToast()
  const { account } = useAccount()
  const { myPosition } = useJobs()
  const [job, setJob] = useState<Job | null>(null)
  const [base, setBase] = useState<{ lat: number; lon: number } | null>(null)
  const [acting, setActing] = useState(false)
  const [acceptError, setAcceptError] = useState<{ message: string; owed: boolean } | null>(null)
  const [declining, setDeclining] = useState(false)
  const [notFound, setNotFound] = useState(false)

  useEffect(() => {
    getJob(id)
      .then(setJob)
      .catch(() => setNotFound(true))
    // The provider's base location, for the map and distance.
    getMyProfile()
      .then((p) => setBase({ lat: parseFloat(p.latitude), lon: parseFloat(p.longitude) }))
      .catch(() => {})
  }, [id])

  // Keep the page current while the job is open, so a change the owner makes
  // (or the job being cancelled) shows up without a reload.
  const openJob = job?.status === "pending" || job?.status === "accepted"
  useEffect(() => {
    if (!openJob) return
    const interval = setInterval(() => {
      if (document.visibilityState === "visible") getJob(id).then(setJob).catch(() => {})
    }, 10_000)
    return () => clearInterval(interval)
  }, [id, openJob])

  // The road route from you to the customer (the server plans it from the
  // position you share). Null when road routing isn't available.
  const routeFrom = job?.status === "accepted" && myPosition ? { lat: myPosition.lat, lon: myPosition.lon } : null
  const route = useJobRoute(job?.id ?? null, routeFrom !== null)
  const routeProgress = useRouteProgress(route, routeFrom)

  if (notFound) {
    return (
      <div className="space-y-6">
        <TopBar title="Job" />
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed py-16 text-center">
          <p className="text-sm text-muted-foreground">
            This job isn&apos;t available on the current account — it may belong to a different account signed in
            earlier.
          </p>
          <Button size="sm" nativeButton={false} render={<Link href="/mechanic/dashboard" />}>
            Back to dashboard
          </Button>
        </div>
      </div>
    )
  }

  async function handleAccept() {
    if (!job) return
    setActing(true)
    setAcceptError(null)
    try {
      setJob(await acceptJob(job.id))
      toast.success("Job accepted", "Chat with the owner to agree the price, then head over.")
    } catch (err) {
      if (isAxiosError(err) && err.response?.status === 403 && err.response.data?.code === "commission_owed") {
        setAcceptError({ message: err.response.data.detail, owed: true })
        toast.error("You can't take new jobs yet", "Settle the commission you owe on your Earnings page.")
      } else {
        // Most likely someone else accepted first, or the request lapsed.
        setAcceptError({ message: "This request is no longer available — it may have been taken or has expired.", owed: false })
        toast.error("Request no longer available", "Another provider got there first, or it expired.")
        getJob(job.id).then(setJob).catch(() => {})
      }
    } finally {
      setActing(false)
    }
  }

  async function handleDecline() {
    if (!job) return
    setActing(true)
    try {
      await declineJob(job.id)
      toast.info("Request declined", "It stays open to other providers nearby.")
      router.push("/mechanic/dashboard")
    } catch {
      toast.error("Couldn't decline", "Please try again.")
    } finally {
      setActing(false)
      setDeclining(false)
    }
  }

  async function handleFinish(amount: number) {
    if (!job) return
    setJob(await finishJob(job.id, amount))
    toast.success("Job finished", "The owner has been asked to pay GHS " + amount.toFixed(2) + ".")
  }

  if (!job) {
    return (
      <div className="flex justify-center py-16">
        <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
      </div>
    )
  }

  const { request } = job
  const photos = request.photo_urls?.length ? request.photo_urls : request.photo ? [request.photo] : []
  const vehicle = [request.vehicle_year, request.vehicle_make, request.vehicle_model].filter(Boolean).join(" ")
  const reqLat = parseFloat(request.latitude)
  const reqLon = parseFloat(request.longitude)
  const driveMin = job.distance_km !== null ? Math.max(1, Math.round((job.distance_km / AVG_SPEED_KMH) * 60)) : null
  const taken = job.status === "accepted" || job.status === "completed"
  // Once the job is accepted the provider's pin follows them live; before that it
  // shows their base so they can judge the distance.
  const youAt = job.status === "accepted" && myPosition ? myPosition : base
  // Along the road when we have a route, otherwise as the crow flies.
  const remainingKm = routeProgress
    ? routeProgress.remainingMeters / 1000
    : job.status === "accepted" && youAt
      ? distanceKm(youAt.lat, youAt.lon, reqLat, reqLon)
      : null
  const etaLabel = routeProgress
    ? formatEtaSeconds(routeProgress.remainingSeconds, routeProgress.remainingMeters)
    : remainingKm !== null
      ? formatEta(remainingKm)
      : undefined
  const distanceLabel =
    job.distance_km === null ? "—" : job.distance_km < 0.1 ? "On your doorstep" : `${job.distance_km} km`

  return (
    <div className="space-y-6 pb-6">
      <TopBar title="Job" />

      {/* Hero */}
      <div
        className="rounded-2xl border px-6 py-6 sm:px-8"
        style={{ background: "linear-gradient(135deg, rgba(5,150,105,0.10), rgba(5,150,105,0.02))" }}
      >
        <div className="flex flex-wrap items-center gap-2">
          <Badge className={statusBadgeClass(job.status)}>{job.status}</Badge>
          <span className="rounded-full bg-accent px-2.5 py-0.5 text-[11px] font-semibold text-accent-foreground">
            {PROVIDER_LABELS[request.service_category]}
          </span>
          {job.status === "pending" && <ElapsedTimer since={job.offered_at ?? job.created_at} until={job.expires_at} />}
          <span className="ml-auto text-[11px] text-muted-foreground">Requested {timeAgo(job.created_at)}</span>
        </div>

        <h1 className="mt-4 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Report</h1>
        <p className="mt-1.5 whitespace-pre-line text-sm font-normal leading-relaxed text-foreground">
          {request.description}
        </p>
        {request.audio && (
          <div className="mt-3 max-w-md">
            <p className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
              <Mic className="h-3.5 w-3.5" />
              Voice note from the owner
            </p>
            <audio controls src={request.audio} className="h-10 w-full" />
          </div>
        )}
        {request.location_landmark && (
          <p className="mt-1.5 flex items-center gap-1.5 text-sm text-muted-foreground">
            <MapPin className="h-4 w-4 shrink-0" />
            {request.location_landmark}
          </p>
        )}

        {taken && (
          <div className="mt-4 flex flex-wrap gap-2">
            <Button
              size="sm"
              onClick={() => document.getElementById("job-chat")?.scrollIntoView({ behavior: "smooth", block: "start" })}
            >
              <MessageCircle className="h-4 w-4" />
              Chat{job.owner_name ? ` with ${job.owner_name}` : ""}
            </Button>
            {job.owner_phone && (
              <Button size="sm" variant="outline" nativeButton={false} render={<a href={`tel:${job.owner_phone}`} />}>
                <Phone className="h-4 w-4" />
                Call
              </Button>
            )}
            {job.status === "accepted" && (
              <Button
                size="sm"
                variant="outline"
                nativeButton={false}
                render={
                  <a
                    href={`https://www.google.com/maps/dir/?api=1&destination=${request.latitude},${request.longitude}`}
                    target="_blank"
                    rel="noopener noreferrer"
                  />
                }
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/brands/google-maps.png" alt="" className="h-4 w-4" />
                Directions
              </Button>
            )}
          </div>
        )}

        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Fact icon={Navigation} label="Distance" value={distanceLabel} sub="from your base" />
          <Fact icon={Clock} label="Drive time" value={driveMin !== null ? `~${driveMin} min` : "—"} sub="approximate" />
          <Fact icon={Car} label="Vehicle" value={vehicle || "Not given"} />
          <Fact
            icon={Calendar}
            label="Sent"
            value={new Date(job.created_at).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}
            sub={new Date(job.created_at).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}
          />
        </div>
      </div>

      {request.edited_at && (job.status === "pending" || job.status === "accepted") && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-amber-500/30 bg-amber-500/10 px-5 py-3.5 text-sm text-amber-800 dark:text-amber-300">
          <Pencil className="mt-0.5 h-4 w-4 shrink-0" />
          <p>
            <span className="font-semibold">The owner updated this request</span> {timeAgo(request.edited_at)}. Check
            the report, vehicle and location below.
          </p>
        </div>
      )}

      {job.status === "cancelled" && (
        <div className="rounded-2xl border border-destructive/25 bg-destructive/5 px-5 py-4">
          <p className="text-sm font-bold text-destructive">The customer cancelled this request</p>
          {job.cancel_reason && <p className="mt-0.5 text-sm text-muted-foreground">Reason: {job.cancel_reason}</p>}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-5">
        {/* ---- Main column: what the owner sent ---- */}
        <div className="space-y-6 lg:col-span-3">
          {photos.length > 0 && (
            <div className="rounded-2xl border bg-card px-5 py-5 sm:px-6">
              <h2 className="mb-3 text-sm font-bold">
                Photos <span className="font-normal text-muted-foreground">({photos.length})</span>
              </h2>
              <PhotoGallery urls={photos} />
            </div>
          )}

          {photos.length === 0 && !request.audio && (
            <div className="flex items-start gap-3 rounded-2xl border border-dashed bg-card px-5 py-5 text-sm text-muted-foreground">
              <Info className="mt-0.5 h-4 w-4 shrink-0" />
              The owner didn&apos;t attach a photo or voice note — you can ask for more detail in the chat once you
              accept.
            </div>
          )}

          <div className="overflow-hidden rounded-2xl border bg-card">
            <div className="flex items-center justify-between px-5 py-4 sm:px-6">
              <h2 className="text-sm font-bold">Where the customer is</h2>
              {job.distance_km !== null && (
                <span className="rounded-full bg-accent px-2.5 py-0.5 text-xs font-semibold text-accent-foreground">
                  {distanceLabel}
                  {driveMin !== null && job.distance_km >= 0.1 ? ` · ~${driveMin} min` : ""}
                </span>
              )}
            </div>
            {job.status === "accepted" && (
              <div className="border-t px-5 pb-4 pt-4 sm:px-6">
                <TripProgress
                  jobId={job.id}
                  remainingKm={remainingKm}
                  etaLabel={routeProgress ? etaLabel : undefined}
                  title={`On the way to ${job.owner_name ?? "the customer"}`}
                  className="border-0 px-0 py-0"
                />
              </div>
            )}
            <div className="h-72 border-t">
              <LiveTrackingMap
                route={route}
                owner={{ lat: reqLat, lon: reqLon }}
                ownerAvatar={job.owner_avatar}
                ownerInitial={job.owner_name?.[0] ?? "C"}
                ownerColor="#059669"
                providerColor="#E11D48"
                provider={
                  youAt
                    ? { lat: youAt.lat, lon: youAt.lon, name: account?.username ?? "You", avatar: account?.avatar ?? null }
                    : null
                }
              />
            </div>
            <p className="flex items-center gap-1.5 border-t px-5 py-2.5 text-xs text-muted-foreground sm:px-6">
              <MapPin className="h-3.5 w-3.5" />
              Green pin: the customer · red pin: {job.status === "accepted" && myPosition ? "you, live" : "your base location"}.
            </p>
          </div>

          {taken && (
            <JobChat jobId={job.id} readOnly={job.status === "completed"} otherName={job.owner_name ?? undefined} />
          )}
        </div>

        {/* ---- Side column: decide / do the job ---- */}
        <div className="space-y-4 lg:col-span-2">
          {job.status === "pending" && (
            <div className="rounded-2xl border bg-card px-6 py-6 lg:sticky lg:top-20">
              <h2 className="text-base font-bold">Can you take this job?</h2>
              <ul className="mt-3 space-y-2 text-xs text-muted-foreground">
                <li className="flex gap-2">
                  <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
                  Check the photos, the voice note and how far it is.
                </li>
                <li className="flex gap-2">
                  <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
                  Accepting opens a chat with the owner — agree the price with them there.
                </li>
                <li className="flex gap-2">
                  <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
                  The first provider to accept gets the job.
                </li>
              </ul>
              {acceptError && (
                <div className="mt-4 flex items-start gap-2 rounded-xl border border-destructive/30 bg-destructive/5 px-3.5 py-3 text-xs text-destructive">
                  <TriangleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  <div>
                    <p>{acceptError.message}</p>
                    {acceptError.owed && (
                      <Link href="/mechanic/earnings" className="mt-1 inline-block font-semibold underline">
                        Go to Earnings
                      </Link>
                    )}
                  </div>
                </div>
              )}
              <div className="mt-5 space-y-2.5">
                <Button className="w-full" size="lg" disabled={acting} onClick={handleAccept}>
                  {acting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
                  Accept job
                </Button>
                <Button
                  variant="outline"
                  className="w-full hover:border-destructive/50 hover:bg-destructive/10 hover:text-destructive"
                  disabled={acting}
                  onClick={() => setDeclining(true)}
                >
                  <X className="h-4 w-4" />
                  Decline
                </Button>
              </div>
            </div>
          )}

          {taken && (
            <div className="rounded-2xl border bg-card px-6 py-5">
              <h2 className="mb-3 text-sm font-bold">Job details</h2>
              <dl className="space-y-3 text-sm">
                {job.price && (
                  <div>
                    <dt className="text-xs text-muted-foreground">Amount charged</dt>
                    <dd className="text-xl font-bold">GHS {job.price}</dd>
                  </div>
                )}
                {job.owner_name && (
                  <div>
                    <dt className="text-xs text-muted-foreground">Customer</dt>
                    <dd className="font-semibold">{job.owner_name}</dd>
                  </div>
                )}
              </dl>
              {job.owner_phone && (
                <Button
                  size="sm"
                  variant="outline"
                  className="mt-4 w-full"
                  nativeButton={false}
                  render={<a href={`tel:${job.owner_phone}`} />}
                >
                  <Phone className="h-4 w-4" />
                  Call {job.owner_phone}
                </Button>
              )}
            </div>
          )}

          {job.status === "accepted" && (
            <FinishJobCard commissionPercent={Number(job.commission_percent)} onFinish={handleFinish} />
          )}

          {job.status === "completed" && <ProviderPaymentStatus job={job} />}
        </div>
      </div>

      <ConfirmModal
        open={declining}
        onClose={() => setDeclining(false)}
        onConfirm={handleDecline}
        title="Decline this request?"
        body="It stays open to the other providers nearby. You won't be able to take it back."
        confirmLabel="Decline"
      />
    </div>
  )
}
