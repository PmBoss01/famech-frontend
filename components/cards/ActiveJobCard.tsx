"use client"

import Link from "next/link"
import { ArrowRight, MapPin, MessageCircle, Phone, Radio } from "lucide-react"

import { useJobs } from "@/components/portal/JobsProvider"
import { Button } from "@/components/ui/button"
import type { Job } from "@/lib/types"

// A job the provider has accepted and is on the way to — everything they need
// to actually get there and finish it, without opening the job page first.
export function ActiveJobCard({ job }: { job: Job }) {
  const { shareLocation, setShareLocation, sharingStatus } = useJobs()
  const { latitude, longitude, location_landmark, description } = job.request
  const directions = `https://www.google.com/maps/dir/?api=1&destination=${latitude},${longitude}`

  return (
    <div className="rounded-2xl border border-primary/30 bg-accent/40 p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-primary">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-60" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-primary" />
            </span>
            Active job
          </p>
          <p className="mt-1.5 line-clamp-2 text-sm font-semibold">{description}</p>
        </div>
        {job.distance_km !== null && (
          <span className="shrink-0 rounded-full bg-card px-2.5 py-1 text-xs font-semibold">{job.distance_km} km</span>
        )}
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
        {location_landmark && (
          <span className="flex items-center gap-1">
            <MapPin className="h-3.5 w-3.5" />
            {location_landmark}
          </span>
        )}
        {job.owner_name && <span>Customer: <span className="font-semibold text-foreground">{job.owner_name}</span></span>}
      </div>

      <div className="mt-4 flex items-center justify-between gap-3 rounded-xl bg-card px-3.5 py-2.5 text-xs">
        <span className="flex items-center gap-2 font-medium">
          <Radio className={`h-3.5 w-3.5 ${sharingStatus === "active" ? "text-primary" : "text-muted-foreground"}`} />
          {sharingStatus === "active" && "Sharing your live location with the customer"}
          {sharingStatus === "waiting" && "Getting your location…"}
          {sharingStatus === "paused" && "Location sharing is paused"}
          {sharingStatus === "denied" && "Location is blocked — allow it in your browser to be tracked"}
          {sharingStatus === "none" && "Location sharing starts once the job is active"}
        </span>
        <button
          type="button"
          onClick={() => setShareLocation(!shareLocation)}
          className="shrink-0 cursor-pointer font-semibold text-primary hover:underline"
        >
          {shareLocation ? "Pause" : "Resume"}
        </button>
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        <Button size="sm" nativeButton={false} render={<a href={directions} target="_blank" rel="noopener noreferrer" />}>
          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-white">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brands/google-maps.png" alt="" className="h-3.5 w-3.5" />
          </span>
          Get directions
        </Button>
        {job.owner_phone && (
          <Button size="sm" variant="outline" nativeButton={false} render={<a href={`tel:${job.owner_phone}`} />}>
            <Phone className="h-4 w-4" />
            Call {job.owner_phone}
          </Button>
        )}
        <Button size="sm" variant="outline" nativeButton={false} render={<Link href={`/mechanic/jobs/${job.id}`} />}>
          <MessageCircle className="h-4 w-4" />
          Chat
        </Button>
        <Button size="sm" variant="ghost" className="ml-auto" nativeButton={false} render={<Link href={`/mechanic/jobs/${job.id}`} />}>
          Finish job
          <ArrowRight className="h-4 w-4" />
        </Button>
      </div>
    </div>
  )
}
