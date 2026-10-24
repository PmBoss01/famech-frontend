"use client"

import { useEffect, useRef } from "react"
import L from "leaflet"
import "leaflet/dist/leaflet.css"

import { glideMarker } from "@/lib/geo"
import { avatarPin, overlapOffsets } from "@/lib/map-pins"
import { addThemedTiles } from "@/lib/map-tiles"
import type { Job, NearbyProvider, ServiceCategory } from "@/lib/types"

const ACCRA: [number, number] = [5.6037, -0.187]

const GHANA_BOUNDS: L.LatLngBoundsExpression = [
  [4.2, -3.6],
  [11.4, 1.4],
]

const WRENCH_PATH =
  '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.106-3.105c.32-.322.863-.22.983.218a6 6 0 0 1-8.259 7.057l-7.91 7.91a1 1 0 0 1-2.999-3l7.91-7.91a6 6 0 0 1 7.057-8.259c.438.12.54.662.219.984z"/>'
const DISC_PATH = '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="2"/>'
const TRUCK_PATH =
  '<path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2"/><path d="M15 18H9"/><path d="M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14"/><circle cx="17" cy="18" r="2"/><circle cx="7" cy="18" r="2"/>'
const CAR_PATH =
  '<path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2"/><circle cx="7" cy="17" r="2"/><path d="M9 17h6"/><circle cx="17" cy="17" r="2"/>'

const CATEGORY_STYLE: Record<ServiceCategory, { path: string; color: string }> = {
  mechanic: { path: WRENCH_PATH, color: "#E11D48" },
  vulcanizer: { path: DISC_PATH, color: "#D97706" },
  towing: { path: TRUCK_PATH, color: "#2563EB" },
}

function carPin(size: number) {
  return L.divIcon({
    className: "famech-provider-map-pin",
    html: `<div style="width:${size}px;height:${size}px;border-radius:999px;background:#1C1917;display:flex;align-items:center;justify-content:center;box-shadow:0 3px 10px rgba(0,0,0,0.3);border:2.5px solid white;">
      <svg width="${Math.round(size * 0.52)}" height="${Math.round(size * 0.52)}" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${CAR_PATH}</svg>
    </div>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  })
}

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!)
}

// The provider's own view of the map: where they are (profile photo or initial
// on the pin), their service radius, the customers waiting on a response, and
// other providers of the same type working nearby.
export function ProviderMap({
  category,
  origin,
  radiusKm,
  jobs,
  peers,
  trips = [],
  selfAvatar,
  selfInitial,
  onSelectJob,
}: {
  category: ServiceCategory
  origin: { lat: number; lon: number } | null
  radiusKm: number
  jobs: Job[]
  peers: NearbyProvider[]
  // Customers this provider has accepted and is heading to: pinned, and joined to the provider by a live line.
  trips?: { id: string; lat: number; lon: number; name: string; avatar: string | null }[]
  selfAvatar: string | null
  selfInitial: string
  onSelectJob: (job: Job) => void
}) {
  const containerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<L.Map | null>(null)
  const originMarkerRef = useRef<L.Marker | null>(null)
  const radiusRef = useRef<L.Circle | null>(null)
  const jobMarkersRef = useRef<L.Marker[]>([])
  const tripMarkersRef = useRef<L.Marker[]>([])
  const tripLinesRef = useRef<L.Polyline[]>([])
  const fittedTripsRef = useRef("")
  const peerMarkersRef = useRef<L.Marker[]>([])
  const onSelectRef = useRef(onSelectJob)

  useEffect(() => {
    onSelectRef.current = onSelectJob
  }, [onSelectJob])

  useEffect(() => {
    if (!containerRef.current) return
    const map = L.map(containerRef.current, {
      center: origin ? [origin.lat, origin.lon] : ACCRA,
      zoom: 13,
      minZoom: 7,
      maxBounds: GHANA_BOUNDS,
      maxBoundsViscosity: 1.0,
    })
    const removeTiles = addThemedTiles(map, { bounds: GHANA_BOUNDS })
    mapRef.current = map
    return () => {
      removeTiles()
      map.remove()
      mapRef.current = null
      originMarkerRef.current = null
      radiusRef.current = null
      jobMarkersRef.current = []
      peerMarkersRef.current = []
    }
    // Mount-only — later origin changes are handled by the effect below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Own position: avatar pin + service-radius circle.
  useEffect(() => {
    const map = mapRef.current
    if (!map || !origin) return
    const latlng: [number, number] = [origin.lat, origin.lon]
    const style = CATEGORY_STYLE[category]
    // Fan out any peer standing on the same spot so neither pin hides the other.
    const selfOffset = overlapOffsets([
      { lat: origin.lat, lon: origin.lon },
      ...peers.map((p) => ({ lat: parseFloat(p.latitude), lon: parseFloat(p.longitude) })),
    ])[0]
    const icon = avatarPin({
      imageUrl: selfAvatar,
      initial: selfInitial,
      color: style.color,
      size: 52,
      badgePath: style.path,
      pulsing: true,
      offsetX: selfOffset,
    })

    if (originMarkerRef.current) {
      originMarkerRef.current.setIcon(icon)
      glideMarker(originMarkerRef.current, latlng)
    } else {
      originMarkerRef.current = L.marker(latlng, { icon, zIndexOffset: 1000 }).addTo(map)
      originMarkerRef.current.bindTooltip("You", { direction: "top", offset: [0, -58], className: "famech-map-label" })
      map.setView(latlng, 13)
    }

    const radiusMeters = Math.max(1, radiusKm) * 1000
    if (radiusRef.current) {
      radiusRef.current.setLatLng(latlng).setRadius(radiusMeters)
    } else {
      radiusRef.current = L.circle(latlng, {
        radius: radiusMeters,
        color: style.color,
        weight: 1.5,
        dashArray: "6 6",
        fillColor: style.color,
        fillOpacity: 0.06,
      }).addTo(map)
    }
  }, [origin, radiusKm, category, selfAvatar, selfInitial, peers])

  // Other providers working nearby.
  useEffect(() => {
    const map = mapRef.current
    if (!map) return
    peerMarkersRef.current.forEach((m) => m.remove())
    const peerOffsets = overlapOffsets([
      ...(origin ? [{ lat: origin.lat, lon: origin.lon }] : []),
      ...peers.map((p) => ({ lat: parseFloat(p.latitude), lon: parseFloat(p.longitude) })),
    ]).slice(origin ? 1 : 0)
    peerMarkersRef.current = peers.map((peer, i) => {
      const style = CATEGORY_STYLE[peer.service_category]
      const marker = L.marker([parseFloat(peer.latitude), parseFloat(peer.longitude)], {
        icon: avatarPin({
          imageUrl: peer.avatar,
          initial: peer.business_name,
          color: style.color,
          size: 38,
          badgePath: style.path,
          offsetX: peerOffsets[i],
        }),
      })
      marker.bindTooltip(`<span>${escapeHtml(peer.business_name)}</span>`, {
        direction: "bottom",
        offset: [peerOffsets[i], 4],
        className: "famech-map-label",
      })
      return marker.addTo(map)
    })
  }, [peers, origin])

  // Customers waiting on this provider.
  useEffect(() => {
    const map = mapRef.current
    if (!map) return
    jobMarkersRef.current.forEach((marker) => marker.remove())
    jobMarkersRef.current = jobs.map((job) => {
      const marker = L.marker([parseFloat(job.request.latitude), parseFloat(job.request.longitude)], {
        icon: carPin(34),
        zIndexOffset: 500,
      })
      const text = escapeHtml(job.request.description)
      marker.bindTooltip(`<span>${text.length > 48 ? `${text.slice(0, 48)}…` : text}</span>`, {
        direction: "bottom",
        offset: [0, 4],
        className: "famech-map-label",
      })
      marker.on("click", () => onSelectRef.current(job))
      return marker.addTo(map)
    })
  }, [jobs])

  // Accepted customers: a green pin on them and a dashed line from the provider,
  // redrawn as the provider moves. The map frames both the first time (and
  // whenever the set of trips changes) — never on every position update.
  useEffect(() => {
    const map = mapRef.current
    if (!map) return
    tripMarkersRef.current.forEach((m) => m.remove())
    tripLinesRef.current.forEach((l) => l.remove())
    tripMarkersRef.current = trips.map((trip) =>
      L.marker([trip.lat, trip.lon], {
        icon: avatarPin({ imageUrl: trip.avatar, initial: trip.name, color: "#059669", size: 46, badgePath: CAR_PATH }),
        zIndexOffset: 900,
      })
        .bindTooltip(trip.name, { direction: "bottom", offset: [0, 4], className: "famech-map-label" })
        .addTo(map)
    )
    tripLinesRef.current = origin
      ? trips.map((trip) =>
          L.polyline(
            [
              [origin.lat, origin.lon],
              [trip.lat, trip.lon],
            ],
            { color: "#E11D48", weight: 4, dashArray: "8 8", opacity: 0.85 }
          ).addTo(map)
        )
      : []

    const key = trips.map((t) => t.id).join(",")
    if (key && origin && fittedTripsRef.current !== key) {
      fittedTripsRef.current = key
      map.fitBounds(L.latLngBounds([[origin.lat, origin.lon], ...trips.map((t) => [t.lat, t.lon] as [number, number])]), {
        padding: [80, 80],
        maxZoom: 16,
      })
    }
    if (!key) fittedTripsRef.current = ""
  }, [trips, origin])

  return <div ref={containerRef} className="h-full w-full" />
}