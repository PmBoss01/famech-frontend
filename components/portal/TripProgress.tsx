"use client"

import { Navigation } from "lucide-react"

import { formatDistance, formatEta, useTripProgress } from "@/lib/geo"
import { cn } from "@/lib/utils"

// "Time left" for a provider heading to a customer: the estimate, the distance,
// and a bar that fills as they get closer. Same bar on every screen that shows a trip.
export function TripProgress({
  jobId,
  remainingKm,
  etaLabel,
  title,
  className,
}: {
  jobId: string
  remainingKm: number | null
  // The time left as worked out along the road; when absent, a rough
  // straight-line estimate from remainingKm is shown instead.
  etaLabel?: string
  title: string
  className?: string
}) {
  const progress = useTripProgress(jobId, remainingKm)
  const arrived = remainingKm !== null && remainingKm < 0.05

  return (
    <div className={cn("rounded-2xl border border-primary/30 bg-card px-5 py-4", className)}>
      <div className="flex items-center justify-between gap-3">
        <p className="flex min-w-0 items-center gap-2 text-sm font-semibold">
          <span className="relative flex h-2 w-2 shrink-0">
            {!arrived && <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-60" />}
            <span className="relative inline-flex h-2 w-2 rounded-full bg-primary" />
          </span>
          <span className="truncate">{title}</span>
        </p>
        <p className="shrink-0 text-right">
          {remainingKm === null ? (
            <span className="text-xs text-muted-foreground">Waiting for location…</span>
          ) : arrived ? (
            <span className="text-sm font-bold text-primary">Arrived</span>
          ) : (
            <>
              <span className="text-lg font-bold tabular-nums">{etaLabel ?? formatEta(remainingKm)}</span>
              <span className="ml-1.5 text-xs text-muted-foreground">· {formatDistance(remainingKm)} left</span>
            </>
          )}
        </p>
      </div>
      <div className="relative mt-3 h-2 overflow-hidden rounded-full bg-secondary">
        <div
          className="h-full rounded-full bg-primary transition-[width] duration-1000 ease-out"
          style={{ width: `${Math.round(progress * 100)}%` }}
        />
      </div>
      <div className="mt-1.5 flex items-center justify-between text-[10px] text-muted-foreground">
        <span className="flex items-center gap-1">
          <Navigation className="h-3 w-3" />
          Started
        </span>
        <span>{Math.round(progress * 100)}%</span>
        <span>At the customer</span>
      </div>
    </div>
  )
}
