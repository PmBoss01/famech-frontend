"use client"

import { useEffect, useRef } from "react"
import L from "leaflet"
import "leaflet/dist/leaflet.css"

const OWNER: [number, number] = [5.6037, -0.187]

const MECHANICS = [
  { name: "Kofi's Auto Repair", offset: [0.014, -0.02], rating: 4.9 },
  { name: "Accra Motor Works", offset: [-0.012, 0.012], rating: 4.6 },
  { name: "Speedy Fix Garage", offset: [0.008, 0.026], rating: 4.8 },
  { name: "Osu Auto Care", offset: [-0.01, -0.028], rating: 4.3 },
  { name: "Circle Car Clinic", offset: [0.016, -0.006], rating: 4.7 },
  { name: "Tema Road Mechanics", offset: [-0.017, -0.01], rating: 4.5 },
] as const

const CAR_PATH =
  '<path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2"/><circle cx="7" cy="17" r="2"/><path d="M9 17h6"/><circle cx="17" cy="17" r="2"/>'

const PERSON_PATH =
  '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>'

// Pole is a plain straight line — kept rigid, never animated.
const FLAG_POLE_PATH = '<path d="M4 22V4" fill="none" stroke="#57534E" stroke-width="2" stroke-linecap="round"/>'

// Cloth is its own closed shape, its left edge coincident with the pole
// (the `Z` close draws that edge as a straight vertical line at x=4) — only
// this piece gets the wave animation, hinged from that shared edge.
const FLAG_CLOTH_PATH =
  '<path class="famech-flag-cloth" d="M4,4a1 1 0 0 1 .4-.8A6 6 0 0 1 8 2c3 0 5 2 7.333 2q2 0 3.067-.8A1 1 0 0 1 20 4v10a1 1 0 0 1-.4.8A6 6 0 0 1 16 16c-3 0-5-2-8-2a6 6 0 0 0-4 1.528Z" fill="#DC2626" stroke="#991B1B" stroke-width="1" stroke-linejoin="round" style="filter:drop-shadow(0 1px 2px rgba(0,0,0,0.35))"/>'

// Planted at the mechanic's start point once travel begins. Pole stays
// straight; `.famech-flag-cloth` in globals.css rotates only the cloth
// around the edge where it meets the pole. `liftPx` raises the anchor above
// the icon's own base so the pole tip lands right at the top edge of the
// start dot instead of overlapping its center.
function flagIcon(size = 20, liftPx = 0) {
  return L.divIcon({
    className: "famech-map-flag",
    html: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" style="display:block;overflow:visible">${FLAG_POLE_PATH}${FLAG_CLOTH_PATH}</svg>`,
    iconSize: [size, size],
    iconAnchor: [size * 0.17, size * 0.92 + liftPx],
  })
}

function starsHtml(rating: number) {
  const rounded = Math.round(rating)
  return Array.from({ length: 5 })
    .map((_, i) => {
      const filled = i < rounded
      return `<svg width="12" height="12" viewBox="0 0 24 24" fill="${filled ? "#059669" : "none"}" stroke="#059669" stroke-width="1.5"><path d="m12 2 3.09 6.26L22 9.27l-5 4.87L18.18 21 12 17.77 5.82 21 7 14.14l-5-4.87 6.91-1.01L12 2Z"/></svg>`
    })
    .join("")
}

const STAR_ROW = starsHtml(5)

function pinIcon(svgPath: string, background: string, size: number, pulsing = false) {
  return L.divIcon({
    className: "famech-map-pin",
    html: `<div style="width:${size}px;height:${size}px;border-radius:999px;background:${background};display:flex;align-items:center;justify-content:center;box-shadow:0 3px 10px rgba(0,0,0,0.3);border:2.5px solid white;${pulsing ? "animation:famech-pulse 1.4s ease-out infinite;" : ""}">
      <svg width="${Math.round(size * 0.52)}" height="${Math.round(size * 0.52)}" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${svgPath}</svg>
    </div>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  })
}

function popupHtml(inner: string) {
  return `<div style="font-family:var(--font-space-grotesk,inherit);min-width:150px">${inner}</div>`
}

function distanceKm([lat1, lon1]: [number, number], [lat2, lon2]: [number, number]) {
  const R = 6371
  const dLat = ((lat2 - lat1) * Math.PI) / 180
  const dLon = ((lon2 - lon1) * Math.PI) / 180
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLon / 2) ** 2
  return R * 2 * Math.asin(Math.sqrt(a))
}

function cubicBezier(p0: number, p1: number, p2: number, p3: number, t: number) {
  const mt = 1 - t
  return mt ** 3 * p0 + 3 * mt ** 2 * t * p1 + 3 * mt * t ** 2 * p2 + t ** 3 * p3
}

/** A gently winding "road" between two points instead of a straight line — a cubic
 * bezier bowed perpendicular to the direct line, sampled into many small segments. */
function curvedRoute(from: [number, number], to: [number, number], segments = 48): [number, number][] {
  const dLat = to[0] - from[0]
  const dLon = to[1] - from[1]
  const len = Math.hypot(dLat, dLon) || 1
  const perpLat = -dLon / len
  const perpLon = dLat / len
  const bend = len * 0.32

  const cp1: [number, number] = [
    from[0] + dLat * 0.33 + perpLat * bend,
    from[1] + dLon * 0.33 + perpLon * bend,
  ]
  const cp2: [number, number] = [
    from[0] + dLat * 0.66 - perpLat * bend * 0.6,
    from[1] + dLon * 0.66 - perpLon * bend * 0.6,
  ]

  const points: [number, number][] = []
  for (let i = 0; i <= segments; i++) {
    const t = i / segments
    points.push([
      cubicBezier(from[0], cp1[0], cp2[0], to[0], t),
      cubicBezier(from[1], cp1[1], cp2[1], to[1], t),
    ])
  }
  return points
}

/** Moves a marker smoothly along a multi-point path over `durationMs`. Returns a
 * cancel function — callers MUST cancel this on unmount/reset, otherwise the
 * rAF loop keeps running against a stale marker/points closure indefinitely. */
function animateAlongPath(
  marker: L.Marker,
  points: [number, number][],
  durationMs: number,
  onDone?: () => void
): () => void {
  if (points.length < 2) return () => {}
  let cancelled = false
  let frameId: number | null = null
  const start = performance.now()

  function tick(now: number) {
    if (cancelled) return
    const t = Math.min(1, (now - start) / durationMs)
    const idx = Math.max(0, Math.min(points.length - 1, t * (points.length - 1)))
    const i0 = Math.min(points.length - 2, Math.floor(idx))
    const i1 = i0 + 1
    const frac = idx - i0
    const p0 = points[i0]
    const p1 = points[i1]
    marker.setLatLng([p0[0] + (p1[0] - p0[0]) * frac, p0[1] + (p1[1] - p0[1]) * frac])
    if (t < 1) {
      frameId = requestAnimationFrame(tick)
    } else {
      onDone?.()
    }
  }
  frameId = requestAnimationFrame(tick)

  return () => {
    cancelled = true
    if (frameId !== null) cancelAnimationFrame(frameId)
  }
}

export function MapHero() {
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!containerRef.current) return

    const map = L.map(containerRef.current, {
      center: OWNER,
      zoom: 14,
      zoomControl: false,
      dragging: false,
      scrollWheelZoom: false,
      doubleClickZoom: false,
      boxZoom: false,
      keyboard: false,
      attributionControl: true,
      renderer: L.svg(),
    })

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap",
      maxZoom: 19,
    }).addTo(map)

    const timeouts: ReturnType<typeof setTimeout>[] = []
    const after = (ms: number, fn: () => void) => timeouts.push(setTimeout(fn, ms))
    let cancelTravel: (() => void) | null = null
    // Cycles through every mechanic across loops rather than always picking the
    // same (nearest) one, so each pass through the story features someone new.
    let cycleIndex = 0

    let mechanicMarkers: { name: string; marker: L.Marker }[] = []
    let ownerMarker: L.Marker | null = null
    let routeLine: L.Polyline | null = null
    let startPointMarker: L.Marker | null = null
    let startDotMarker: L.CircleMarker | null = null
    // Scripted narrative moments (owner's complaint/thanks/payment, the accepted
    // mechanic's accept-prompt/fixed-notice) use ONE standalone popup instance,
    // deliberately separate from each marker's own bound popup — which stays
    // reserved for hover info at all times, so hovering a mechanic never shows
    // stale story content instead of their name/distance/rating.
    let storyPopup: L.Popup | null = null

    function showStoryPopup(latlng: [number, number], html: string, offset: [number, number]) {
      if (storyPopup) map.closePopup(storyPopup)
      storyPopup = L.popup({ closeButton: false, className: "famech-map-popup", offset })
        .setLatLng(latlng)
        .setContent(popupHtml(html))
        .openOn(map)
    }

    function closeStoryPopup() {
      if (storyPopup) map.closePopup(storyPopup)
      storyPopup = null
    }

    function clearScene() {
      cancelTravel?.()
      cancelTravel = null
      closeStoryPopup()
      mechanicMarkers.forEach(({ marker }) => map.removeLayer(marker))
      mechanicMarkers = []
      if (ownerMarker) map.removeLayer(ownerMarker)
      ownerMarker = null
      if (routeLine) map.removeLayer(routeLine)
      routeLine = null
      if (startPointMarker) map.removeLayer(startPointMarker)
      startPointMarker = null
      if (startDotMarker) map.removeLayer(startDotMarker)
      startDotMarker = null
    }

    function runSequence() {
      const mechanicLatLngs = MECHANICS.map((m) => ({
        name: m.name,
        rating: m.rating,
        latlng: [OWNER[0] + m.offset[0], OWNER[1] + m.offset[1]] as [number, number],
      }))
      const nearest = mechanicLatLngs[cycleIndex % mechanicLatLngs.length]
      cycleIndex += 1
      const findByName = (name: string) => mechanicMarkers.find((m) => m.name === name)?.marker

      // 1. Owner appears with their complaint
      let t = 300
      after(t, () => {
        ownerMarker = L.marker(OWNER, { icon: pinIcon(CAR_PATH, "#059669", 36) }).addTo(map)
        showStoryPopup(
          OWNER,
          `<p style="margin:0;font-size:13px;font-weight:700">Car won't start!</p>
           <p style="margin:2px 0 0;font-size:11px;color:#78716C">Clicking noise, need help</p>`,
          [0, -20]
        )
      })

      // 2. Owner's complaint closes, mechanics pop in around them — each gets a
      // permanent name-tag tooltip that expands to show distance + rating on
      // hover. This deliberately uses Leaflet's TOOLTIP system, not popups:
      // Leaflet only tracks one open POPUP per map at a time, so a popup-based
      // hover would get force-closed every time the automatic story below opens
      // its own popup (which happens every 1-2 seconds) — tooltips have no such
      // shared-singleton conflict, so hover keeps working throughout the loop.
      t += 2000
      after(t, closeStoryPopup)
      t += 300
      MECHANICS.forEach((_, i) => {
        after(t + i * 160, () => {
          const mech = mechanicLatLngs[i]
          const marker = L.marker(mech.latlng, { icon: pinIcon(PERSON_PATH, "#6B7280", 30) }).addTo(map)
          const km = distanceKm(OWNER, mech.latlng)
          const nameOnly = `<span>${mech.name}</span>`
          const detailed = `<div style="text-align:center"><span style="font-weight:700">${mech.name}</span><br/><span style="font-size:9.5px;color:#78716C">${km.toFixed(1)} km</span><div style="margin-top:2px;display:flex;justify-content:center;gap:1px">${starsHtml(mech.rating)}</div></div>`
          marker.bindTooltip(nameOnly, {
            permanent: true,
            direction: "bottom",
            offset: [0, 4],
            className: "famech-map-label",
          })
          marker.on("mouseover", () => marker.setTooltipContent(detailed))
          marker.on("mouseout", () => marker.setTooltipContent(nameOnly))
          mechanicMarkers.push({ name: mech.name, marker })
        })
      })
      t += MECHANICS.length * 160 + 500

      // 3. Nearest mechanic gets a story popup: name, distance, Accept
      after(t, () => {
        const km = distanceKm(OWNER, nearest.latlng)
        const marker = findByName(nearest.name)
        marker?.setIcon(pinIcon(PERSON_PATH, "#059669", 32, true))
        showStoryPopup(
          nearest.latlng,
          `<p style="margin:0;font-size:13px;font-weight:700">${nearest.name}</p>
           <p style="margin:2px 0 8px;font-size:11px;color:#78716C">${km.toFixed(1)} km away</p>
           <div style="background:#059669;color:#fff;text-align:center;padding:6px;border-radius:8px;font-size:12px;font-weight:700">Accept</div>`,
          [0, -18]
        )
      })
      t += 1900

      // 4. Accepted — route draws (curvy), the owner's pin pulses as the
      // destination, then the mechanic travels the route slowly.
      const route = curvedRoute(nearest.latlng, OWNER)
      after(t, () => {
        closeStoryPopup()
        const marker = findByName(nearest.name)
        marker?.setIcon(pinIcon(PERSON_PATH, "#059669", 32))

        startDotMarker = L.circleMarker(nearest.latlng, {
          radius: 5,
          color: "#fff",
          weight: 2,
          fillColor: "#059669",
          fillOpacity: 1,
        }).addTo(map)

        ownerMarker?.setIcon(pinIcon(CAR_PATH, "#059669", 36, true))

        routeLine = L.polyline(route, { color: "#059669", weight: 5, opacity: 0.9 }).addTo(map)
        const path = routeLine.getElement() as SVGPathElement | undefined
        if (path) {
          const length = path.getTotalLength()
          path.style.strokeDasharray = `${length}`
          path.style.strokeDashoffset = `${length}`
          path.style.transition = "stroke-dashoffset 1.3s cubic-bezier(0.22, 1, 0.36, 1)"
          requestAnimationFrame(() => {
            path.style.strokeDashoffset = "0"
          })
        }
      })
      t += 700

      const TRAVEL_MS = 7000
      after(t, () => {
        const marker = findByName(nearest.name)
        if (marker) cancelTravel = animateAlongPath(marker, route, TRAVEL_MS)
        // Same point as the start dot — `liftPx` (dot radius + border) raises
        // the flag so its pole plants right at the dot's tip instead of
        // overlapping its center.
        startPointMarker = L.marker(nearest.latlng, { icon: flagIcon(20, 7) }).addTo(map)
      })
      t += TRAVEL_MS + 400

      // 5. Mechanic arrives — stop the owner's pulsing, show "Fixed successfully!"
      after(t, () => {
        ownerMarker?.setIcon(pinIcon(CAR_PATH, "#059669", 36))
        showStoryPopup(
          nearest.latlng,
          `<p style="margin:0;font-size:13px;font-weight:700">Fixed successfully!</p>
           <p style="margin:2px 0 0;font-size:11px;color:#78716C">Job complete</p>`,
          [0, -18]
        )
      })
      t += 1900
      after(t, closeStoryPopup)
      t += 300

      // 6. Owner: "Thank you!" + stars
      after(t, () => {
        showStoryPopup(
          OWNER,
          `<p style="margin:0;font-size:13px;font-weight:700">Thank you!</p>
           <div style="margin-top:4px;display:flex;gap:1px">${STAR_ROW}</div>`,
          [0, -20]
        )
      })
      t += 2100
      after(t, closeStoryPopup)
      t += 300

      // 7. Payment
      after(t, () => {
        showStoryPopup(
          OWNER,
          `<p style="margin:0;font-size:11px;color:#78716C">Payment successful</p>
           <p style="margin:2px 0 0;font-size:16px;font-weight:700;color:#059669">GHS 300</p>`,
          [0, -20]
        )
      })
      t += 2200

      // 8. Reset and loop
      after(t, () => {
        clearScene()
        runSequence()
      })
    }

    after(200, runSequence)

    return () => {
      timeouts.forEach(clearTimeout)
      cancelTravel?.()
      map.remove()
    }
  }, [])

  return <div ref={containerRef} className="h-full w-full" />
}
