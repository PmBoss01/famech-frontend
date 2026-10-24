import { useEffect, useState } from "react"
import type L from "leaflet"

export const AVG_SPEED_KMH = 25

export function distanceKm(lat1: number, lon1: number, lat2: number, lon2: number) {
  const rad = (d: number) => (d * Math.PI) / 180
  const a =
    Math.sin(rad(lat2 - lat1) / 2) ** 2 +
    Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(rad(lon2 - lon1) / 2) ** 2
  return 6371 * 2 * Math.asin(Math.sqrt(a))
}

/** Rough time left at an average urban speed (straight-line, so approximate):
 * seconds under a minute, minutes after, and "Arrived" once they're basically there. */
export function formatEta(remainingKm: number) {
  if (remainingKm < 0.05) return "Arrived"
  const seconds = Math.round((remainingKm / AVG_SPEED_KMH) * 3600)
  if (seconds < 60) return `${Math.max(10, Math.round(seconds / 5) * 5)} sec`
  const minutes = Math.round(seconds / 60)
  return minutes === 1 ? "1 min" : `${minutes} min`
}

export function formatDistance(km: number) {
  return km < 1 ? `${Math.max(10, Math.round((km * 1000) / 10) * 10)} m` : `${km.toFixed(1)} km`
}

/** How far along the trip is (0-1), measured against the furthest the provider
 * has been from the customer. That furthest distance is remembered per job in
 * the browser so a page reload doesn't restart the bar. */
export function useTripProgress(jobId: string | null, remainingKm: number | null) {
  const key = jobId ? `fomec_trip_${jobId}` : null
  const [initial, setInitial] = useState<number | null>(null)

  useEffect(() => {
    if (!key || remainingKm === null) return
    let stored = 0
    try {
      stored = Number(localStorage.getItem(key)) || 0
    } catch {
      // storage unavailable — fall back to what we've seen this visit
    }
    const next = Math.max(stored, remainingKm)
    if (next !== stored) {
      try {
        localStorage.setItem(key, String(next))
      } catch {
        // ignore
      }
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setInitial((prev) => Math.max(prev ?? 0, next))
  }, [key, remainingKm])

  if (remainingKm === null || !initial || initial <= 0) return 0
  return Math.min(1, Math.max(0, 1 - remainingKm / initial))
}

/** Glide a marker to a new position instead of jumping, so movement looks live. */
export function glideMarker(marker: L.Marker, to: [number, number], ms = 1200) {
  const from = marker.getLatLng()
  const start = performance.now()
  const state = marker as unknown as { _glide?: number }
  if (state._glide) cancelAnimationFrame(state._glide)
  function step(now: number) {
    const t = Math.min(1, (now - start) / ms)
    const eased = 1 - (1 - t) * (1 - t)
    marker.setLatLng([from.lat + (to[0] - from.lat) * eased, from.lng + (to[1] - from.lng) * eased])
    if (t < 1) state._glide = requestAnimationFrame(step)
  }
  state._glide = requestAnimationFrame(step)
}
