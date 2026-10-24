"use client"

import { useEffect, useRef } from "react"
import L from "leaflet"
import "leaflet/dist/leaflet.css"

import { addThemedTiles } from "@/lib/map-tiles"

const ACCRA: [number, number] = [5.6037, -0.187]

const GHANA_BOUNDS: L.LatLngBoundsExpression = [
  [4.2, -3.6],
  [11.4, 1.4],
]

const PIN_HTML = `<svg width="34" height="34" viewBox="0 0 24 24" fill="#059669" stroke="white" stroke-width="1.5" style="filter:drop-shadow(0 2px 3px rgba(0,0,0,0.35))"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3" fill="white" stroke="none"/></svg>`

// A real map for choosing a location: the pin shows exactly where the
// coordinates point, and can be dragged (or the map tapped) to fine-tune it.
export function LocationMap({
  lat,
  lon,
  onPick,
}: {
  lat: number | null
  lon: number | null
  onPick: (lat: number, lon: number) => void
}) {
  const containerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<L.Map | null>(null)
  const markerRef = useRef<L.Marker | null>(null)
  const onPickRef = useRef(onPick)

  useEffect(() => {
    onPickRef.current = onPick
  }, [onPick])

  useEffect(() => {
    if (!containerRef.current) return
    const map = L.map(containerRef.current, {
      center: ACCRA,
      zoom: 12,
      minZoom: 7,
      maxBounds: GHANA_BOUNDS,
      maxBoundsViscosity: 1.0,
      scrollWheelZoom: false,
    })
    const removeTiles = addThemedTiles(map, { bounds: GHANA_BOUNDS })
    map.on("click", (e: L.LeafletMouseEvent) => onPickRef.current(e.latlng.lat, e.latlng.lng))
    mapRef.current = map
    return () => {
      removeTiles()
      map.remove()
      mapRef.current = null
      markerRef.current = null
    }
  }, [])

  useEffect(() => {
    const map = mapRef.current
    if (!map || lat === null || lon === null) return
    const latlng: [number, number] = [lat, lon]
    if (markerRef.current) {
      markerRef.current.setLatLng(latlng)
    } else {
      const marker = L.marker(latlng, {
        draggable: true,
        icon: L.divIcon({ className: "", html: PIN_HTML, iconSize: [34, 34], iconAnchor: [17, 32] }),
      }).addTo(map)
      marker.on("dragend", () => {
        const p = marker.getLatLng()
        onPickRef.current(p.lat, p.lng)
      })
      markerRef.current = marker
    }
    map.setView(latlng, Math.max(map.getZoom(), 16))
  }, [lat, lon])

  return <div ref={containerRef} className="h-full w-full" />
}
