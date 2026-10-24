"use client"

import { useEffect, useRef } from "react"
import L from "leaflet"
import "leaflet/dist/leaflet.css"

import { glideMarker } from "@/lib/geo"
import { avatarPin } from "@/lib/map-pins"
import { addThemedTiles } from "@/lib/map-tiles"

const CAR_PATH =
  '<path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2"/><circle cx="7" cy="17" r="2"/><path d="M9 17h6"/><circle cx="17" cy="17" r="2"/>'

export interface TrackedProvider {
  lat: number
  lon: number
  name: string
  avatar: string | null
}

// Where the owner's car is, and (once the provider starts sharing) where the
// provider is right now — both on one map, joined by a dashed line.
export function LiveTrackingMap({
  owner,
  ownerAvatar,
  ownerInitial,
  provider,
  providerColor = "#E11D48",
  ownerColor = "#059669",
}: {
  owner: { lat: number; lon: number }
  ownerAvatar: string | null
  ownerInitial: string
  provider: TrackedProvider | null
  // Pin and route colour for the provider; the owner's own pin is always green.
  providerColor?: string
  // Pin colour for the owner/customer (green on the owner's own screens).
  ownerColor?: string
}) {
  const containerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<L.Map | null>(null)
  const ownerMarkerRef = useRef<L.Marker | null>(null)
  const providerMarkerRef = useRef<L.Marker | null>(null)
  const lineRef = useRef<L.Polyline | null>(null)
  const fittedRef = useRef(false)

  useEffect(() => {
    if (!containerRef.current) return
    const map = L.map(containerRef.current, { center: [owner.lat, owner.lon], zoom: 15, scrollWheelZoom: false })
    const removeTiles = addThemedTiles(map)
    mapRef.current = map
    return () => {
      removeTiles()
      map.remove()
      mapRef.current = null
      ownerMarkerRef.current = null
      providerMarkerRef.current = null
      lineRef.current = null
      fittedRef.current = false
    }
    // Mount-only; markers are kept in sync by the effect below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    const map = mapRef.current
    if (!map) return

    const ownerIcon = avatarPin({ imageUrl: ownerAvatar, initial: ownerInitial, color: ownerColor, size: 46, badgePath: CAR_PATH })
    if (ownerMarkerRef.current) ownerMarkerRef.current.setLatLng([owner.lat, owner.lon]).setIcon(ownerIcon)
    else ownerMarkerRef.current = L.marker([owner.lat, owner.lon], { icon: ownerIcon }).addTo(map)

    if (provider) {
      const icon = avatarPin({ imageUrl: provider.avatar, initial: provider.name, color: providerColor, size: 52, pulsing: true })
      if (providerMarkerRef.current) {
        providerMarkerRef.current.setIcon(icon)
        glideMarker(providerMarkerRef.current, [provider.lat, provider.lon])
      }
      else providerMarkerRef.current = L.marker([provider.lat, provider.lon], { icon, zIndexOffset: 1000 }).addTo(map)

      const path: [number, number][] = [
        [provider.lat, provider.lon],
        [owner.lat, owner.lon],
      ]
      if (lineRef.current) lineRef.current.setLatLngs(path)
      else lineRef.current = L.polyline(path, { color: providerColor, weight: 4, dashArray: "8 8", opacity: 0.85 }).addTo(map)

      // Frame both pins the first time the provider appears; after that leave
      // the viewport alone so it doesn't fight the owner panning/zooming.
      if (!fittedRef.current) {
        map.fitBounds(L.latLngBounds(path), { padding: [60, 60], maxZoom: 16 })
        fittedRef.current = true
      }
    }
  }, [owner.lat, owner.lon, ownerAvatar, ownerInitial, provider, providerColor, ownerColor])

  return <div ref={containerRef} className="h-full w-full" />
}
