"use client"

import Link from "next/link"
import { ArrowRight, Image as ImageIcon, MapPin, Mic, Navigation } from "lucide-react"

import { ElapsedTimer } from "@/components/cards/ElapsedTimer"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { statusBadgeClass } from "@/lib/status"
import type { Job } from "@/lib/types"

// A request waiting on the provider. There's deliberately no Accept/Decline
// here: they open the request, read what the owner sent, weigh up whether they
// can do the job, and decide on the request page.
export function JobCard({ job }: { job: Job; onUpdate?: () => void }) {
  return (
    <div className="rounded-2xl border bg-card p-4">
      <div className="flex items-start justify-between gap-3">
        <Link href={`/mechanic/jobs/${job.id}`} className="line-clamp-2 flex-1 text-sm font-semibold hover:underline">
          {job.request.description}
        </Link>
        <Badge className={statusBadgeClass(job.status)}>{job.status}</Badge>
      </div>
      <div className="mt-2.5 flex items-center gap-3 text-xs text-muted-foreground">
        {job.distance_km !== null && (
          <span className="flex items-center gap-1 font-semibold text-foreground">
            <Navigation className="h-3.5 w-3.5 text-primary" />
            {job.distance_km < 0.1 ? "On your doorstep" : `${job.distance_km} km away`}
          </span>
        )}
        {job.request.location_landmark && (
          <span className="flex items-center gap-1">
            <MapPin className="h-3.5 w-3.5" />
            {job.request.location_landmark}
          </span>
        )}
        {job.request.photo && (
          <span
            title="Photo attached"
            className="flex h-[22px] w-[22px] items-center justify-center rounded-[7px] bg-secondary text-secondary-foreground"
          >
            <ImageIcon className="h-3 w-3" />
          </span>
        )}
        {job.request.audio && (
          <span
            title="Voice note attached"
            className="flex h-[22px] w-[22px] items-center justify-center rounded-[7px] bg-secondary text-secondary-foreground"
          >
            <Mic className="h-3 w-3" />
          </span>
        )}
      </div>
      {job.status === "pending" && (
        <div className="mt-3 flex items-center justify-between gap-3">
          <ElapsedTimer since={job.offered_at ?? job.created_at} until={job.expires_at} />
          <Button size="sm" nativeButton={false} render={<Link href={`/mechanic/jobs/${job.id}`} />}>
            Review request
            <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      )}
    </div>
  )
}
