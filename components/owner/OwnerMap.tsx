"use client"

import { useEffect, useRef, useState } from "react"
import L from "leaflet"
import "leaflet/dist/leaflet.css"

import { ProviderInfoSheet } from "@/components/owner/ProviderInfoSheet"
import { listNearbyMechanics } from "@/lib/mechanics"
import type { NearbyProvider, ServiceCategory } from "@/lib/types"

const ACCRA: [number, number] = [5.6037, -0.187]

// Roughly Ghana's bounding box, with a little padding — keeps the map
// restricted to Ghana rather than a pannable/zoomable whole-world map.
const GHANA_BOUNDS: L.LatLngBoundsExpression = [
  [4.2, -3.6],
  [11.4, 1.4],
]

const CAR_PATH =
  '<path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2"/><circle cx="7" cy="17" r="2"/><path d="M9 17h6"/><circle cx="17" cy="17" r="2"/>'

const WRENCH_PATH =
  '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.106-3.105c.32-.322.863-.22.983.218a6 6 0 0 1-8.259 7.057l-7.91 7.91a1 1 0 0 1-2.999-3l7.91-7.91a6 6 0 0 1 7.057-8.259c.438.12.54.662.219.984z"/>'

const DISC_PATH = '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="2"/>'

const TRUCK_PATH =
  '<path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2"/><path d="M15 18H9"/><path d="M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14"/><circle cx="17" cy="18" r="2"/><circle cx="7" cy="18" r="2"/>'

const CATEGORY_STYLE: Record<ServiceCategory, { path: string; color: string }> = {
  mechanic: { path: WRENCH_PATH, color: "#059669" },
  vulcanizer: { path: DISC_PATH, color: "#D97706" },
  towing: { path: TRUCK_PATH, color: "#2563EB" },
}

function pinIcon(svgPath: string, background: string, size: number) {
  return L.divIcon({
    className: "famech-owner-map-pin",
    html: `<div style="width:${size}px;height:${size}px;border-radius:999px;background:${background};display:flex;align-items:center;justify-content:center;box-shadow:0 3px 10px rgba(0,0,0,0.3);border:2.5px solid white;">
      <svg width="${Math.round(size * 0.52)}" height="${Math.round(size * 0.52)}" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${svgPath}</svg>
    </div>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  })
}

export function OwnerMap({
  serviceCategory,
  location,
}: {
  serviceCategory: ServiceCategory
  location: { lat: number; lon: number } | null
}) {
  const containerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<L.Map | null>(null)
  const ownerMarkerRef = useRef<L.Marker | null>(null)
  const providerMarkersRef = useRef<L.Marker[]>([])
  const [selectedProvider, setSelectedProvider] = useState<NearbyProvider | null>(null)

  // Map init — once.
  useEffect(() => {
    if (!containerRef.current) return
    const map = L.map(containerRef.current, {
      center: location ? [location.lat, location.lon] : ACCRA,
      zoom: 14,
      minZoom: 7,
      maxBounds: GHANA_BOUNDS,
      maxBoundsViscosity: 1.0,
      zoomControl: true,
      attributionControl: true,
    })
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap",
      maxZoom: 19,
      bounds: GHANA_BOUNDS,
    }).addTo(map)
    mapRef.current = map

    return () => {
      map.remove()
      mapRef.current = null
    }
    // Intentionally mount-only: `location` here just seeds the initial center
    // before it's resolved (falling back to Accra) — the effect below handles
    // recentering as real location updates arrive. Re-running this effect on
    // every location change would tear down and recreate the whole map.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Owner marker + recenter when a real location resolves.
  useEffect(() => {
    const map = mapRef.current
    if (!map || !location) return

    map.setView([location.lat, location.lon], 14)
    if (ownerMarkerRef.current) {
      ownerMarkerRef.current.setLatLng([location.lat, location.lon])
    } else {
      ownerMarkerRef.current = L.marker([location.lat, location.lon], {
        icon: pinIcon(CAR_PATH, "#1C1917", 38),
        zIndexOffset: 1000,
      }).addTo(map)
    }
  }, [location])

  // Fetch + render nearby providers whenever the category or location changes.
  useEffect(() => {
    const map = mapRef.current
    if (!map || !location) return

    let cancelled = false
    listNearbyMechanics({ latitude: location.lat, longitude: location.lon, service_category: serviceCategory }).then(
      (providers) => {
        if (cancelled) return

        providerMarkersRef.current.forEach((marker) => marker.remove())
        providerMarkersRef.current = []

        const style = CATEGORY_STYLE[serviceCategory]
        providers.forEach((provider) => {
          const marker = L.marker([parseFloat(provider.latitude), parseFloat(provider.longitude)], {
            icon: pinIcon(style.path, style.color, 32),
          })
          marker.on("click", () => setSelectedProvider(provider))
          marker.addTo(map)
          providerMarkersRef.current.push(marker)
        })
      }
    )

    return () => {
      cancelled = true
    }
  }, [serviceCategory, location])

  useEffect(() => {
    // Closes any open info sheet when switching category — the selected
    // provider's marker is about to be removed from the map anyway.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSelectedProvider(null)
  }, [serviceCategory])

  return (
    <div className="relative h-[70vh] min-h-[420px] w-full overflow-hidden border-y">
      <div ref={containerRef} className="h-full w-full" />
      {selectedProvider && (
        <ProviderInfoSheet provider={selectedProvider} onClose={() => setSelectedProvider(null)} />
      )}
    </div>
  )
}
