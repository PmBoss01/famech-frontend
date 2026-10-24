"use client"

import Link from "next/link"
import { ArrowRight, BellRing, Navigation } from "lucide-react"

import { ElapsedTimer } from "@/components/cards/ElapsedTimer"
import type { Job } from "@/lib/types"

// Sits at the very top of the provider dashboard whenever requests are waiting,
// so they can't be missed. It's only an alert: tapping a row opens the request
// to read and decide — nothing can be accepted or declined from here.
export function NewRequestAlert({ jobs }: { jobs: Job[] }) {
  if (jobs.length === 0) return null
  const shown = jobs.slice(0, 3)

  return (
    <div
      className="famech-alert-in famech-alert-glow overflow-hidden rounded-2xl border border-primary/40"
      style={{ background: "linear-gradient(135deg, rgba(5,150,105,0.14), rgba(5,150,105,0.04))" }}
    >
      <div className="flex items-center gap-3 px-5 py-3.5">
        <span className="famech-pulse flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
          <BellRing className="famech-bell-ring h-4.5 w-4.5" />
        </span>
        <div className="min-w-0">
          <p className="text-sm font-bold">
            {jobs.length === 1 ? "New request near you" : `${jobs.length} new requests near you`}
          </p>
          <p className="text-xs text-muted-foreground">
            Open one to see what the owner sent, then decide if you can take it.
          </p>
        </div>
      </div>

      <ul className="divide-y border-t border-primary/15 bg-card/70">
        {shown.map((job, i) => (
          <li key={job.id} className="famech-row-in" style={{ animationDelay: `${150 + i * 90}ms` }}>
            <Link
              href={`/mechanic/jobs/${job.id}`}
              className="group flex items-center gap-3 px-5 py-3 transition-colors hover:bg-accent/50"
            >
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold">{job.request.description}</p>
                <p className="mt-0.5 flex items-center gap-3 text-xs text-muted-foreground">
                  {job.distance_km !== null && (
                    <span className="flex items-center gap-1 font-medium text-foreground">
                      <Navigation className="h-3 w-3 text-primary" />
                      {job.distance_km < 0.1 ? "On your doorstep" : `${job.distance_km} km away`}
                    </span>
                  )}
                  <ElapsedTimer since={job.offered_at ?? job.created_at} until={job.expires_at} />
                </p>
              </div>
              <span className="flex shrink-0 items-center gap-1 text-xs font-semibold text-primary">
                Review
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </span>
            </Link>
          </li>
        ))}
      </ul>
      {jobs.length > shown.length && (
        <p className="border-t border-primary/15 px-5 py-2 text-center text-xs text-muted-foreground">
          + {jobs.length - shown.length} more below
        </p>
      )}
    </div>
  )
}
