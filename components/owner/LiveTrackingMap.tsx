"use client"

import { useState } from "react"
import dynamic from "next/dynamic"

import { LeafletTrackingMap } from "@/components/owner/LeafletTrackingMap"
import type { TrackedProvider, TrackingMapProps } from "@/components/owner/tracking-types"

export type { TrackedProvider }

// MapLibre reads `window` as soon as it is imported, so it can't be loaded
// while the page is rendered on the server.
const MapLibreTrackingMap = dynamic(
  () => import("@/components/owner/MapLibreTrackingMap").then((m) => m.MapLibreTrackingMap),
  { ssr: false, loading: () => <div className="h-full w-full animate-pulse bg-secondary" /> }
)

// Where the owner's car is, and (once the provider starts sharing) where the
// provider is right now. The main map follows the road route and moves the
// provider along it; if it can't start (no WebGL, tiles unreachable) the
// simpler OpenStreetMap map takes over, with a straight line between the two.
export function LiveTrackingMap(props: TrackingMapProps) {
  const [fallback, setFallback] = useState(false)

  if (fallback) return <LeafletTrackingMap {...props} />
  return <MapLibreTrackingMap {...props} onUnavailable={() => setFallback(true)} />
}
