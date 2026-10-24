"use client"

import { useEffect, useRef, useState } from "react"
import L from "leaflet"
import "leaflet/dist/leaflet.css"

import { ProviderInfoSheet } from "@/components/owner/ProviderInfoSheet"
import { glideMarker } from "@/lib/geo"
import { avatarPin, overlapOffsets } from "@/lib/map-pins"
import { PROVIDER_LABELS } from "@/lib/provider"
import { addThemedTiles } from "@/lib/map-tiles"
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
  mechanic: { path: WRENCH_PATH, color: "#E11D48" },
  vulcanizer: { path: DISC_PATH, color: "#D97706" },
  towing: { path: TRUCK_PATH, color: "#2563EB" },
}

export function OwnerMap({
  serviceCategory,
  location,
  searchQuery = "",
  ownerAvatar = null,
  ownerInitial = "?",
  trip = null,
}: {
  serviceCategory: ServiceCategory
  location: { lat: number; lon: number } | null
  searchQuery?: string
  ownerAvatar?: string | null
  ownerInitial?: string
  // A provider who has accepted and is on the way: their live position, joined
  // to where the owner asked for help. While it's set, the map follows the trip.
  trip?: {
    provider: { lat: number; lon: number; name: string; avatar: string | null; color: string; profileId: string | null }
    dest: { lat: number; lon: number }
  } | null
}) {
  const containerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<L.Map | null>(null)
  const ownerMarkerRef = useRef<L.Marker | null>(null)
  const tripMarkerRef = useRef<L.Marker | null>(null)
  const tripLineRef = useRef<L.Polyline | null>(null)
  const destMarkerRef = useRef<L.Marker | null>(null)
  const tripFittedRef = useRef(false)
  const providerMarkersRef = useRef<L.Marker[]>([])
  const [selectedProvider, setSelectedProvider] = useState<NearbyProvider | null>(null)
  const [providers, setProviders] = useState<NearbyProvider[]>([])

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
    const removeTiles = addThemedTiles(map, { bounds: GHANA_BOUNDS })
    mapRef.current = map

    return () => {
      removeTiles()
      map.remove()
      mapRef.current = null
    }
    // Intentionally mount-only: `location` here just seeds the initial center
    // before it's resolved (falling back to Accra) — the effect below handles
    // recentering as real location updates arrive. Re-running this effect on
    // every location change would tear down and recreate the whole map.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Frame the map around the owner AND the nearest providers, so they're
  // actually in view instead of sitting off-screen a few km away. Re-frames
  // when the category switches, the owner's location resolves, or the first
  // providers arrive — never on the 10s refresh, so it won't fight panning.
  const framedRef = useRef("")
  useEffect(() => {
    const map = mapRef.current
    if (!map) return
    const key = `${serviceCategory}|${location ? "loc" : "noloc"}|${providers.length > 0 ? "has" : "none"}`
    if (framedRef.current === key) return
    framedRef.current = key

    const points: L.LatLngTuple[] = []
    if (location) points.push([location.lat, location.lon])
    providers.slice(0, 10).forEach((p) => points.push([parseFloat(p.latitude), parseFloat(p.longitude)]))
    if (points.length === 0) return
    if (points.length === 1) map.setView(points[0], 14)
    else map.fitBounds(L.latLngBounds(points), { padding: [80, 80], maxZoom: 15 })
  }, [providers, location, serviceCategory])

  // Every active provider of the selected type, kept live: loads straight away
  // (from the owner's location, or central Accra until it's known), refreshes
  // every few seconds so providers going on/offline appear and vanish, and
  // empties instantly on a category switch so stale pins never linger.
  const centerLat = location?.lat ?? ACCRA[0]
  const centerLon = location?.lon ?? ACCRA[1]
  useEffect(() => {
    let cancelled = false
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setProviders([])
    const load = () =>
      listNearbyMechanics({
        latitude: centerLat,
        longitude: centerLon,
        service_category: serviceCategory,
        radius_km: 1000,
      })
        .then((result) => {
          if (!cancelled) setProviders(result)
        })
        .catch(() => {})
    load()
    const interval = setInterval(() => {
      if (document.visibilityState === "visible") load()
    }, 10_000)
    return () => {
      cancelled = true
      clearInterval(interval)
    }
  }, [serviceCategory, centerLat, centerLon])

  const tripProfileId = trip?.provider.profileId ?? null
  const hasTrip = trip !== null

  // Render the owner's pin and a pin for every provider matching the search
  // box. Done together so pins that share a spot (a provider at the owner's
  // exact location, say) can be fanned apart instead of hiding one another.
  // Kept separate from the fetch above so typing a search doesn't re-hit the
  // API, just re-filters what's already been fetched.
  useEffect(() => {
    const map = mapRef.current
    if (!map) return

    providerMarkersRef.current.forEach((marker) => marker.remove())
    providerMarkersRef.current = []
    ownerMarkerRef.current?.remove()
    ownerMarkerRef.current = null

    const query = searchQuery.trim().toLowerCase()
    const visible = (query ? providers.filter((p) => p.business_name.toLowerCase().includes(query)) : providers).filter(
      (p) => !tripProfileId || p.id !== tripProfileId
    )
    const ownerPoint = hasTrip ? null : location

    const points = [
      ...(ownerPoint ? [{ lat: ownerPoint.lat, lon: ownerPoint.lon }] : []),
      ...visible.map((p) => ({ lat: parseFloat(p.latitude), lon: parseFloat(p.longitude) })),
    ]
    const offsets = overlapOffsets(points)
    const providerOffsets = ownerPoint ? offsets.slice(1) : offsets

    if (ownerPoint) {
      const marker = L.marker([ownerPoint.lat, ownerPoint.lon], {
        icon: avatarPin({
          imageUrl: ownerAvatar,
          initial: ownerInitial,
          color: "#059669",
          size: 52,
          badgePath: CAR_PATH,
          pulsing: true,
          offsetX: offsets[0],
        }),
        zIndexOffset: 1000,
      }).addTo(map)
      marker.bindTooltip("You", { direction: "top", offset: [offsets[0], -58], className: "famech-map-label" })
      ownerMarkerRef.current = marker
    }

    visible.forEach((provider, i) => {
      const style = CATEGORY_STYLE[provider.service_category]
      const marker = L.marker([parseFloat(provider.latitude), parseFloat(provider.longitude)], {
        icon: avatarPin({
          imageUrl: provider.avatar,
          initial: provider.business_name,
          color: style.color,
          size: 42,
          badgePath: style.path,
          offsetX: providerOffsets[i],
        }),
        zIndexOffset: 500,
      })
      marker.bindTooltip(provider.business_name, {
        direction: "bottom",
        offset: [providerOffsets[i], 4],
        className: "famech-map-label",
      })
      marker.on("click", () => setSelectedProvider(provider))
      marker.addTo(map)
      providerMarkersRef.current.push(marker)
    })
  }, [providers, searchQuery, serviceCategory, location, ownerAvatar, ownerInitial, tripProfileId, hasTrip])

  useEffect(() => {
    // Closes any open info sheet when switching category — the selected
    // provider's marker is about to be removed from the map anyway.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSelectedProvider(null)
  }, [serviceCategory])

  // Live trip: the provider's pin glides to each new position and a dashed line
  // keeps them joined to the customer. Framed once when the trip starts.
  const tripKey = trip ? `${trip.dest.lat},${trip.dest.lon}` : ""
  useEffect(() => {
    const map = mapRef.current
    if (!map) return
    if (!trip) {
      tripMarkerRef.current?.remove()
      tripLineRef.current?.remove()
      destMarkerRef.current?.remove()
      tripMarkerRef.current = null
      tripLineRef.current = null
      destMarkerRef.current = null
      tripFittedRef.current = false
      return
    }
    const { provider, dest } = trip

    // The destination: where the owner asked for help, so the line always ends on a pin.
    const destIcon = avatarPin({ imageUrl: ownerAvatar, initial: ownerInitial, color: "#059669", size: 52, badgePath: CAR_PATH, pulsing: true })
    if (destMarkerRef.current) {
      destMarkerRef.current.setLatLng([dest.lat, dest.lon]).setIcon(destIcon)
    } else {
      destMarkerRef.current = L.marker([dest.lat, dest.lon], { icon: destIcon, zIndexOffset: 1100 })
        .bindTooltip("You", { direction: "top", offset: [0, -58], className: "famech-map-label" })
        .addTo(map)
    }
    const icon = avatarPin({ imageUrl: provider.avatar, initial: provider.name, color: provider.color, size: 52, pulsing: true })
    const at: [number, number] = [provider.lat, provider.lon]
    if (tripMarkerRef.current) {
      tripMarkerRef.current.setIcon(icon)
      glideMarker(tripMarkerRef.current, at)
    } else {
      tripMarkerRef.current = L.marker(at, { icon, zIndexOffset: 1200 })
        .bindTooltip(provider.name, { direction: "top", offset: [0, -58], className: "famech-map-label" })
        .addTo(map)
    }
    const path: [number, number][] = [at, [dest.lat, dest.lon]]
    if (tripLineRef.current) tripLineRef.current.setLatLngs(path)
    else tripLineRef.current = L.polyline(path, { color: provider.color, weight: 4, dashArray: "8 8", opacity: 0.85 }).addTo(map)

    if (!tripFittedRef.current) {
      tripFittedRef.current = true
      map.fitBounds(L.latLngBounds(path), { padding: [90, 90], maxZoom: 16 })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trip?.provider.lat, trip?.provider.lon, trip?.provider.color, tripKey, Boolean(trip), ownerAvatar, ownerInitial])

  return (
    <div className="relative h-[70vh] min-h-[420px] w-full overflow-hidden border-y">
      <div ref={containerRef} className="h-full w-full" />
      <div className="pointer-events-none absolute left-1/2 top-3 z-[500] -translate-x-1/2 rounded-full border bg-card/95 px-3.5 py-1.5 text-xs font-semibold shadow-md backdrop-blur">
        <span className="flex items-center gap-2">
          <span className="relative flex h-2 w-2">
            {providers.length > 0 && (
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-60" />
            )}
            <span
              className={`relative inline-flex h-2 w-2 rounded-full ${providers.length > 0 ? "bg-primary" : "bg-muted-foreground/40"}`}
            />
          </span>
          {providers.length > 0
            ? `${providers.length} ${PROVIDER_LABELS[serviceCategory].toLowerCase()}${providers.length === 1 ? "" : "s"} available`
            : `No ${PROVIDER_LABELS[serviceCategory].toLowerCase()}s online right now`}
        </span>
      </div>
      {selectedProvider && (
        <ProviderInfoSheet provider={selectedProvider} onClose={() => setSelectedProvider(null)} />
      )}
    </div>
  )
}
