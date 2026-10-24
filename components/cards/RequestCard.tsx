"use client"

import Link from "next/link"
import { Check, ChevronRight, Clock, Image as ImageIcon, MapPin, MessageCircle, Mic, Radar, Trash2, Wrench } from "lucide-react"

import { ElapsedTimer } from "@/components/cards/ElapsedTimer"
import { offerWindow } from "@/lib/offers"
import { PROVIDER_LABELS } from "@/lib/provider"
import { cn } from "@/lib/utils"
import type { ServiceRequest } from "@/lib/types"

function timeAgo(iso: string) {
  const mins = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000))
  if (mins < 1) return "just now"
  if (mins < 60) return `${mins} min ago`
  const hours = Math.round(mins / 60)
  if (hours < 24) return `${hours} hr ago`
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short" })
}

// Three-segment progress: asking providers -> accepted/on the way -> done.
function Progress({ stage }: { stage: 0 | 1 | 2 | 3 }) {
  return (
    <div className="flex gap-1.5" aria-hidden>
      {[1, 2, 3].map((n) => (
        <span key={n} className={cn("h-1.5 flex-1 rounded-full", n <= stage ? "bg-primary" : "bg-secondary")} />
      ))}
    </div>
  )
}

function distanceKm(lat1: number, lon1: number, lat2: number, lon2: number) {
  const rad = (d: number) => (d * Math.PI) / 180
  const a =
    Math.sin(rad(lat2 - lat1) / 2) ** 2 +
    Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(rad(lon2 - lon1) / 2) ** 2
  return 6371 * 2 * Math.asin(Math.sqrt(a))
}

export function RequestCard({
  request,
  onDelete,
  onChat,
}: {
  request: ServiceRequest
  onExpire?: () => void
  // Given for requests that can be removed from the list (expired ones).
  onDelete?: (request: ServiceRequest) => void
  // Given for requests a provider has accepted: opens the chat with them.
  onChat?: (jobId: string, providerName: string) => void
}) {
  const acceptedJob = request.jobs.find((job) => job.status === "accepted" || job.status === "completed")
  const askedNow = request.jobs.filter((job) => job.status === "pending")
  const window = offerWindow(request.jobs, request.created_at)
  const accepted = request.status === "accepted"
  const exhausted = request.search_state === "exhausted"
  // Straight-line ETA at ~25 km/h once the provider has started sharing their position.
  const eta =
    acceptedJob?.mechanic_latitude && acceptedJob.mechanic_longitude
      ? Math.max(
          1,
          Math.round(
            (distanceKm(
              parseFloat(acceptedJob.mechanic_latitude),
              parseFloat(acceptedJob.mechanic_longitude),
              parseFloat(request.latitude),
              parseFloat(request.longitude)
            ) /
              25) *
              60
          )
        )
      : null

  const showDelete = onDelete !== undefined && exhausted
  const showChat = onChat !== undefined && acceptedJob !== undefined && request.status === "accepted"

  return (
    <div className="relative">
    <Link
      href={`/owner/requests/${request.id}`}
      className="group block overflow-hidden rounded-2xl border bg-card transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md"
    >
      <div className="flex gap-4 px-5 pb-4 pt-5">
        {/* Thumbnail: the fault photo, or a service icon */}
        <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl border bg-accent text-accent-foreground">
          {request.photo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={request.photo} alt="" className="h-full w-full object-cover" />
          ) : (
            <Wrench className="h-6 w-6" />
          )}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-3">
            <p className="line-clamp-2 text-sm font-semibold leading-snug">{request.description}</p>
            <span
              className={cn(
                "shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold",
                accepted
                  ? "bg-primary/10 text-primary"
                  : exhausted
                    ? "bg-secondary text-secondary-foreground"
                    : "bg-amber-500/15 text-amber-700 dark:text-amber-400"
              )}
            >
              {accepted ? "Accepted" : exhausted ? "Expired" : "Searching"}
            </span>
          </div>

          <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
            <span className="rounded-full bg-secondary px-2 py-0.5 font-medium text-secondary-foreground">
              {PROVIDER_LABELS[request.service_category]}
            </span>
            <span className="flex items-center gap-1">
              <Clock className="h-3 w-3" />
              {timeAgo(request.created_at)}
            </span>
            {request.location_landmark && (
              <span className="flex min-w-0 items-center gap-1">
                <MapPin className="h-3 w-3 shrink-0" />
                <span className="truncate">{request.location_landmark}</span>
              </span>
            )}
            {request.photo && <ImageIcon className="h-3 w-3" aria-label="Photo attached" />}
            {request.audio && <Mic className="h-3 w-3" aria-label="Voice note attached" />}
          </div>
        </div>
      </div>

      <div className="px-5 pb-4">
        <Progress stage={accepted ? 2 : exhausted ? 0 : 1} />
      </div>

      {/* Footer: who it's with and what happens next */}
      <div className={cn("flex items-center gap-3 border-t bg-secondary/40 px-5 py-3 text-xs", (showDelete || showChat) && "pr-14")}>
        {acceptedJob ? (
          <>
            <span className="flex h-7 w-7 shrink-0 items-center justify-center overflow-hidden rounded-full bg-accent text-[11px] font-bold text-accent-foreground">
              {acceptedJob.mechanic_avatar ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={acceptedJob.mechanic_avatar} alt="" className="h-full w-full object-cover" />
              ) : (
                acceptedJob.mechanic_name[0]?.toUpperCase()
              )}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate font-semibold">{acceptedJob.mechanic_name}</span>
              <span className="flex items-center gap-1 text-muted-foreground">
                <Check className="h-3 w-3 text-primary" />
                {eta !== null ? `About ${eta} min away` : "Accepted — getting ready"}
                {acceptedJob.price ? ` · quoted GHS ${acceptedJob.price}` : ""}
              </span>
            </span>
          </>
        ) : askedNow.length > 0 ? (
          <>
            <Radar className="h-4 w-4 shrink-0 text-primary" />
            <span className="min-w-0 flex-1 truncate">
              {askedNow.length === 1 ? (
                <>
                  Waiting for <span className="font-semibold">{askedNow[0].mechanic_name}</span>
                </>
              ) : (
                <>
                  Sent to <span className="font-semibold">{askedNow.length} providers</span> nearby
                </>
              )}
            </span>
            {window && <ElapsedTimer since={window.since} until={window.until} label="searching" />}
          </>
        ) : (
          <>
            <Radar className="h-4 w-4 shrink-0 text-muted-foreground" />
            <span className="flex-1 text-muted-foreground">
              {request.search_state === "exhausted" ? "No provider yet — tap to search again" : "Finding a provider…"}
            </span>
          </>
        )}
        <span className="flex shrink-0 items-center gap-0.5 font-semibold text-primary">
          View
          <ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
        </span>
      </div>
    </Link>
    {showChat && acceptedJob && (
      <button
        type="button"
        onClick={() => onChat?.(acceptedJob.id, acceptedJob.mechanic_name)}
        aria-label={`Chat with ${acceptedJob.mechanic_name}`}
        title={`Chat with ${acceptedJob.mechanic_name}`}
        className="absolute bottom-0 right-3 flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg text-primary transition-colors hover:bg-primary/10"
      >
        <MessageCircle className="h-4.5 w-4.5" />
      </button>
    )}
    {showDelete && (
      // Sits on the card itself, far right, so it always deletes this one request.
      <button
        type="button"
        onClick={() => onDelete?.(request)}
        aria-label="Delete this request"
        title="Delete this request"
        className="absolute bottom-0 right-3 flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
      >
        <Trash2 className="h-4 w-4" />
      </button>
    )}
    </div>
  )
}
