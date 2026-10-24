import L from "leaflet"

function esc(value: string) {
  return value.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!)
}

// A location pin whose head is the person's profile picture — or, when they
// haven't set one, their name initial. The pointed tail marks the exact spot.
// `badgePath` adds a small service-type glyph (wrench/disc/truck) at the corner.
export function avatarPin({
  imageUrl,
  initial,
  color,
  size = 44,
  badgePath,
  pulsing = false,
  offsetX = 0,
}: {
  imageUrl?: string | null
  initial: string
  color: string
  size?: number
  badgePath?: string
  pulsing?: boolean
  // Sideways nudge in screen pixels (see overlapOffsets) — keeps pins that
  // share a spot from hiding one another.
  offsetX?: number
}) {
  const tail = 9
  const head = imageUrl
    ? `<img src="${esc(imageUrl)}" alt="" style="width:100%;height:100%;object-fit:cover;display:block" />`
    : `<span style="font-weight:700;font-size:${Math.round(size * 0.42)}px;color:${color};line-height:1">${esc(initial.slice(0, 1).toUpperCase() || "?")}</span>`
  const badge = badgePath
    ? `<span style="position:absolute;right:-4px;top:-4px;width:${Math.round(size * 0.4)}px;height:${Math.round(size * 0.4)}px;border-radius:999px;background:${color};border:2px solid #fff;display:flex;align-items:center;justify-content:center"><svg width="${Math.round(size * 0.22)}" height="${Math.round(size * 0.22)}" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">${badgePath}</svg></span>`
    : ""

  return L.divIcon({
    className: "famech-avatar-pin",
    html: `<div style="position:relative;width:${size}px;height:${size + tail}px;filter:drop-shadow(0 3px 5px rgba(0,0,0,0.35))">
      <div style="position:absolute;left:50%;bottom:0;width:${tail * 1.6}px;height:${tail * 1.6}px;background:${color};transform:translateX(-50%) rotate(45deg);border-radius:2px"></div>
      <div style="position:relative;width:${size}px;height:${size}px;border-radius:999px;background:#fff;border:3px solid ${color};overflow:hidden;display:flex;align-items:center;justify-content:center;${pulsing ? "animation:famech-pulse 1.4s ease-out infinite;" : ""}">${head}</div>
      ${badge}
    </div>`,
    iconSize: [size, size + tail],
    iconAnchor: [size / 2 - offsetX, size + tail],
  })
}

function metersBetween(a: { lat: number; lon: number }, b: { lat: number; lon: number }) {
  const rad = (d: number) => (d * Math.PI) / 180
  const h =
    Math.sin(rad(b.lat - a.lat) / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lon - a.lon) / 2) ** 2
  return 6371000 * 2 * Math.asin(Math.sqrt(h))
}

/** Pins that sit (almost) on the same spot would stack and hide each other.
 * Returns a sideways pixel offset per point that fans each such cluster out in
 * a row, centred on the real location. Points on their own get 0. */
export function overlapOffsets(points: { lat: number; lon: number }[], thresholdMeters = 40, stepPx = 52): number[] {
  const group: number[] = points.map((_, i) => i)
  const find = (i: number): number => (group[i] === i ? i : (group[i] = find(group[i])))
  for (let i = 0; i < points.length; i++) {
    for (let j = i + 1; j < points.length; j++) {
      if (metersBetween(points[i], points[j]) <= thresholdMeters) group[find(j)] = find(i)
    }
  }
  const members = new Map<number, number[]>()
  points.forEach((_, i) => members.set(find(i), [...(members.get(find(i)) ?? []), i]))
  const offsets = points.map(() => 0)
  members.forEach((idxs) => {
    if (idxs.length < 2) return
    idxs.forEach((pointIndex, k) => {
      offsets[pointIndex] = (k - (idxs.length - 1) / 2) * stepPx
    })
  })
  return offsets
}
