"use client"

import { useEffect, useRef, useState } from "react"
import * as maplibregl from "maplibre-gl"
import "maplibre-gl/dist/maplibre-gl.css"
import { useTheme } from "next-themes"
import { LocateFixed } from "lucide-react"

import type { TrackingMapProps } from "@/components/owner/tracking-types"
import {
  buildPath,
  decodePolyline,
  metersBetween,
  pointAtDistance,
  remainingPath,
  snapToPath,
  type LatLon,
  type RoutePath,
} from "@/lib/route-geometry"

// MapLibre does its heavy lifting in a web worker. Bundlers can't find it on
// their own, so point it at the copy the bundler emits for us.
if (typeof window !== "undefined") {
  maplibregl.setWorkerUrl(new URL("maplibre-gl/dist/maplibre-gl-worker.mjs", import.meta.url).toString())
}

// Free vector map styles from OpenFreeMap (no key, no limits; the style's own
// attribution is shown by the map). Positron is the quiet light style.
const LIGHT_STYLE = "https://tiles.openfreemap.org/styles/positron"
const DARK_STYLE = "https://tiles.openfreemap.org/styles/dark"

const CAR_PATH =
  '<path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2"/><circle cx="7" cy="17" r="2"/><path d="M9 17h6"/><circle cx="17" cy="17" r="2"/>'

// The provider is shown on the road (snapped to the route) unless their GPS is
// further than this from it, in which case we trust the GPS and wait for the
// server to plan a new route.
const OFF_ROUTE_METERS = 120
const MOVE_MS = 3800
const LOAD_TIMEOUT_MS = 12000
const FIT_PADDING = { top: 70, right: 60, bottom: 70, left: 60 }

function esc(value: string) {
  return value.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!)
}

function headHtml(imageUrl: string | null, initial: string, color: string, size: number) {
  return imageUrl
    ? `<img src="${esc(imageUrl)}" alt="" style="width:100%;height:100%;object-fit:cover;display:block" />`
    : `<span style="font:700 ${Math.round(size * 0.42)}px/1 var(--font-poppins,system-ui);color:${color}">${esc(initial.slice(0, 1).toUpperCase() || "?")}</span>`
}

// The customer: a pin with their picture, its tip on the exact spot.
function ownerPinElement(imageUrl: string | null, initial: string, color: string) {
  const size = 46
  const tail = 9
  const el = document.createElement("div")
  el.style.cssText = `width:${size}px;height:${size + tail}px;filter:drop-shadow(0 3px 5px rgba(0,0,0,0.3))`
  el.innerHTML = `<div style="position:relative;width:${size}px;height:${size + tail}px">
    <div style="position:absolute;left:50%;bottom:0;width:${tail * 1.6}px;height:${tail * 1.6}px;background:${color};transform:translateX(-50%) rotate(45deg);border-radius:2px"></div>
    <div style="position:relative;width:${size}px;height:${size}px;border-radius:999px;background:#fff;border:3px solid ${color};overflow:hidden;display:flex;align-items:center;justify-content:center">${headHtml(imageUrl, initial, color, size)}</div>
    <span style="position:absolute;right:-4px;top:-4px;width:${Math.round(size * 0.4)}px;height:${Math.round(size * 0.4)}px;border-radius:999px;background:${color};border:2px solid #fff;display:flex;align-items:center;justify-content:center"><svg width="${Math.round(size * 0.22)}" height="${Math.round(size * 0.22)}" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">${CAR_PATH}</svg></span>
  </div>`
  return el
}

// The provider: a round picture with a small arrow that turns to face the
// way they're driving, centred on their position.
function providerElement(imageUrl: string | null, initial: string, color: string) {
  const size = 48
  const el = document.createElement("div")
  el.style.cssText = `position:relative;width:${size}px;height:${size}px`
  el.innerHTML = `<div data-heading style="position:absolute;inset:-12px;transition:transform 700ms ease-out">
      <div style="position:absolute;left:50%;top:0;transform:translateX(-50%);width:0;height:0;border-left:8px solid transparent;border-right:8px solid transparent;border-bottom:13px solid ${color}"></div>
    </div>
    <div style="position:absolute;inset:0;border-radius:999px;background:#fff;border:3px solid ${color};overflow:hidden;display:flex;align-items:center;justify-content:center;box-shadow:0 3px 8px rgba(0,0,0,0.3)">${headHtml(imageUrl, initial, color, size)}</div>`
  return { el, heading: el.querySelector<HTMLElement>("[data-heading]")! }
}

function bearingTo(a: LatLon, b: LatLon) {
  const rad = (d: number) => (d * Math.PI) / 180
  const y = Math.sin(rad(b.lon - a.lon)) * Math.cos(rad(b.lat))
  const x = Math.cos(rad(a.lat)) * Math.sin(rad(b.lat)) - Math.sin(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.cos(rad(b.lon - a.lon))
  return ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360
}

const SOURCE = "trip-route"
const CASING = "trip-route-casing"
const LINE = "trip-route-line"
const DASHED = "trip-route-dashed"

// The Uber/Bolt-style tracking map: a quiet road map, the road route in colour,
// and the provider moving along it with their heading, the way a ride arrives.
// Built on MapLibre and OpenFreeMap tiles: free, no account, no key.
export function MapLibreTrackingMap({
  owner,
  ownerAvatar,
  ownerInitial,
  provider,
  providerColor = "#E11D48",
  ownerColor = "#059669",
  route = null,
  onUnavailable,
}: TrackingMapProps & { onUnavailable?: () => void }) {
  const containerRef = useRef<HTMLDivElement>(null)
  const { resolvedTheme } = useTheme()
  const dark = resolvedTheme === "dark"
  const [ready, setReady] = useState(false)
  const [userMoved, setUserMoved] = useState(false)

  const mapRef = useRef<maplibregl.Map | null>(null)
  const ownerMarkerRef = useRef<maplibregl.Marker | null>(null)
  const providerRef = useRef<{ marker: maplibregl.Marker; heading: HTMLElement } | null>(null)
  const pathRef = useRef<RoutePath | null>(null)
  const routeKeyRef = useRef<string | null>(null)
  const shownDistanceRef = useRef(0)
  const shownPointRef = useRef<LatLon | null>(null)
  const frameRef = useRef(0)
  const fittedRef = useRef(false)
  const userMovedRef = useRef(false)
  // What the route layers should show, kept so they can be redrawn after the
  // map style changes (light <-> dark replaces every layer).
  const lineRef = useRef<{ points: LatLon[]; dashed: boolean }>({ points: [], dashed: false })
  const styleRef = useRef({ dark, color: providerColor })
  styleRef.current = { dark, color: providerColor } // eslint-disable-line react-hooks/refs

  // Primitives, so a parent passing a fresh `provider` object on every render
  // doesn't restart the move animation.
  const providerLat = provider?.lat ?? null
  const providerLon = provider?.lon ?? null
  const routePolyline = route?.polyline ?? null

  function paintLine() {
    const map = mapRef.current
    if (!map || !map.getSource(SOURCE)) return
    const { points, dashed } = lineRef.current
    const { dark: isDark, color } = styleRef.current
    ;(map.getSource(SOURCE) as maplibregl.GeoJSONSource).setData({
      type: "Feature",
      properties: {},
      geometry: { type: "LineString", coordinates: points.map((p) => [p.lon, p.lat]) },
    })
    map.setPaintProperty(CASING, "line-color", isDark ? "#111214" : "#ffffff")
    map.setPaintProperty(LINE, "line-color", color)
    map.setPaintProperty(DASHED, "line-color", color)
    map.setLayoutProperty(CASING, "visibility", dashed ? "none" : "visible")
    map.setLayoutProperty(LINE, "visibility", dashed ? "none" : "visible")
    map.setLayoutProperty(DASHED, "visibility", dashed ? "visible" : "none")
  }

  function ensureRouteLayers() {
    const map = mapRef.current
    if (!map || map.getSource(SOURCE)) return
    map.addSource(SOURCE, { type: "geojson", data: { type: "Feature", properties: {}, geometry: { type: "LineString", coordinates: [] } } })
    const layout = { "line-cap": "round", "line-join": "round" } as const
    map.addLayer({ id: CASING, type: "line", source: SOURCE, layout, paint: { "line-width": 10, "line-opacity": 0.95, "line-color": "#ffffff" } })
    map.addLayer({ id: LINE, type: "line", source: SOURCE, layout, paint: { "line-width": 5, "line-opacity": 0.95, "line-color": "#059669" } })
    map.addLayer({
      id: DASHED,
      type: "line",
      source: SOURCE,
      layout: { ...layout, visibility: "none" },
      paint: { "line-width": 4, "line-opacity": 0.9, "line-color": "#059669", "line-dasharray": [2, 1.6] },
    })
    paintLine()
  }

  // Create the map once.
  useEffect(() => {
    if (!containerRef.current) return
    let loaded = false
    let map: maplibregl.Map
    try {
      map = new maplibregl.Map({
        container: containerRef.current,
        style: styleRef.current.dark ? DARK_STYLE : LIGHT_STYLE,
        center: [owner.lon, owner.lat],
        zoom: 15,
        attributionControl: { compact: true },
        cooperativeGestures: true,
        dragRotate: false,
        pitchWithRotate: false,
        touchPitch: false,
      })
    } catch {
      // No WebGL on this device: use the simple map instead.
      onUnavailable?.()
      return
    }
    mapRef.current = map
    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), "bottom-right")
    map.on("dragstart", () => {
      userMovedRef.current = true
      setUserMoved(true)
    })
    // Every time a style finishes loading (first load, theme change), put the route layers back.
    map.on("style.load", () => {
      ensureRouteLayers()
    })
    map.on("load", () => {
      loaded = true
      setReady(true)
    })
    const timeout = setTimeout(() => {
      if (!loaded) onUnavailable?.()
    }, LOAD_TIMEOUT_MS)

    return () => {
      clearTimeout(timeout)
      cancelAnimationFrame(frameRef.current)
      ownerMarkerRef.current?.remove()
      providerRef.current?.marker.remove()
      ownerMarkerRef.current = null
      providerRef.current = null
      map.remove()
      mapRef.current = null
      fittedRef.current = false
      setReady(false)
    }
    // Mount-only; everything below keeps the map in sync with the props.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Follow the light/dark theme.
  const lastDarkRef = useRef(dark)
  useEffect(() => {
    const map = mapRef.current
    if (!ready || !map || lastDarkRef.current === dark) return
    lastDarkRef.current = dark
    map.setStyle(dark ? DARK_STYLE : LIGHT_STYLE)
  }, [ready, dark])

  // The customer's pin.
  useEffect(() => {
    const map = mapRef.current
    if (!ready || !map) return
    ownerMarkerRef.current?.remove()
    ownerMarkerRef.current = new maplibregl.Marker({ element: ownerPinElement(ownerAvatar, ownerInitial, ownerColor), anchor: "bottom" })
      .setLngLat([owner.lon, owner.lat])
      .addTo(map)
  }, [ready, owner.lat, owner.lon, ownerAvatar, ownerInitial, ownerColor])

  // The provider, the road route and the camera.
  useEffect(() => {
    const map = mapRef.current
    if (!ready || !map) return

    // 1. The route's path, rebuilt only when the route itself changes.
    if (route) {
      if (routeKeyRef.current !== route.polyline) {
        const next = buildPath(decodePolyline(route.polyline, route.polyline_precision))
        pathRef.current = next
        routeKeyRef.current = route.polyline
        // A new route starts from the provider's position, so the marker
        // restarts from where that is on it.
        shownDistanceRef.current = provider ? snapToPath(next, { lat: provider.lat, lon: provider.lon }).distance : 0
      }
    } else {
      pathRef.current = null
      routeKeyRef.current = null
    }
    const path = pathRef.current

    const setLine = (points: LatLon[], dashed: boolean) => {
      lineRef.current = { points, dashed }
      paintLine()
    }

    // 2. No provider yet: just the customer.
    if (!provider) {
      providerRef.current?.marker.remove()
      providerRef.current = null
      shownPointRef.current = null
      setLine([], false)
      return
    }

    // 3. The provider's marker.
    if (!providerRef.current) {
      const { el, heading } = providerElement(provider.avatar, provider.name, providerColor)
      providerRef.current = {
        marker: new maplibregl.Marker({ element: el, anchor: "center" }).setLngLat([provider.lon, provider.lat]).addTo(map),
        heading,
      }
      shownPointRef.current = { lat: provider.lat, lon: provider.lon }
    }
    const { marker, heading } = providerRef.current
    cancelAnimationFrame(frameRef.current)

    if (path && path.totalMeters > 0) {
      // 4a. On the road: snap to the route and drive along it.
      const snapped = snapToPath(path, { lat: provider.lat, lon: provider.lon })
      const onRoute = snapped.offRouteMeters <= OFF_ROUTE_METERS
      // Never slide backwards on GPS noise.
      const from = shownDistanceRef.current
      const target = onRoute ? Math.max(from, snapped.distance) : from
      const start = performance.now()
      const reduce = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches

      const step = (now: number) => {
        const t = reduce ? 1 : Math.min(1, (now - start) / MOVE_MS)
        const d = from + (target - from) * t
        const { point, bearing } = pointAtDistance(path, d)
        const at = onRoute ? point : { lat: provider.lat, lon: provider.lon }
        marker.setLngLat([at.lon, at.lat])
        shownPointRef.current = at
        heading.style.transform = `rotate(${bearing}deg)`
        shownDistanceRef.current = d
        if (t < 1) frameRef.current = requestAnimationFrame(step)
        else setLine(remainingPath(path, d), false)
      }
      frameRef.current = requestAnimationFrame(step)
      setLine(remainingPath(path, from), false)
    } else {
      // 4b. No road route (not available, or not yet): glide in a straight
      // line and join the two pins with a dashed line.
      const from = shownPointRef.current ?? { lat: provider.lat, lon: provider.lon }
      const to = { lat: provider.lat, lon: provider.lon }
      const start = performance.now()
      const step = (now: number) => {
        const t = Math.min(1, (now - start) / 1200)
        const eased = 1 - (1 - t) * (1 - t)
        const at = { lat: from.lat + (to.lat - from.lat) * eased, lon: from.lon + (to.lon - from.lon) * eased }
        marker.setLngLat([at.lon, at.lat])
        shownPointRef.current = at
        if (t < 1) frameRef.current = requestAnimationFrame(step)
      }
      frameRef.current = requestAnimationFrame(step)
      setLine([to, { lat: owner.lat, lon: owner.lon }], true)
      if (metersBetween(from, to) > 0) heading.style.transform = `rotate(${bearingTo(from, to)}deg)`
    }

    // 5. Frame the trip the first time there is one; after that leave the
    // camera alone unless the provider drives out of view.
    if (!fittedRef.current || (!userMovedRef.current && !map.getBounds().contains([provider.lon, provider.lat]))) {
      const bounds = new maplibregl.LngLatBounds([owner.lon, owner.lat], [owner.lon, owner.lat])
      const framePoints = path ? remainingPath(path, shownDistanceRef.current) : [{ lat: provider.lat, lon: provider.lon }]
      framePoints.forEach((p) => bounds.extend([p.lon, p.lat]))
      map.fitBounds(bounds, { padding: FIT_PADDING, maxZoom: 17, duration: fittedRef.current ? 600 : 0 })
      fittedRef.current = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, providerLat, providerLon, provider?.avatar, provider?.name, routePolyline, providerColor, owner.lat, owner.lon, dark])

  function recenter() {
    const map = mapRef.current
    if (!map) return
    const bounds = new maplibregl.LngLatBounds([owner.lon, owner.lat], [owner.lon, owner.lat])
    const at = shownPointRef.current ?? (provider ? { lat: provider.lat, lon: provider.lon } : null)
    if (at) bounds.extend([at.lon, at.lat])
    if (at) map.fitBounds(bounds, { padding: FIT_PADDING, maxZoom: 17, duration: 600 })
    else map.easeTo({ center: [owner.lon, owner.lat], zoom: 15 })
    userMovedRef.current = false
    setUserMoved(false)
  }

  return (
    <div className="relative h-full w-full bg-secondary">
      <div ref={containerRef} className="h-full w-full" />
      {ready && userMoved && (
        <button
          type="button"
          onClick={recenter}
          className="absolute left-3 top-3 z-10 flex cursor-pointer items-center gap-1.5 rounded-full border bg-card px-3 py-2 text-xs font-semibold shadow-md"
        >
          <LocateFixed className="h-4 w-4" />
          Recenter
        </button>
      )}
    </div>
  )
}
