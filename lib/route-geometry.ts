// Pure geometry for the live tracking map: reading an encoded route, finding
// where along it a GPS point is, and how far is left. No browser or map APIs,
// so it can be tested on its own.

export interface LatLon {
  lat: number
  lon: number
}

export interface RoutePath {
  points: LatLon[]
  /** Metres from the start to each point; same length as `points`. */
  cumulative: number[]
  totalMeters: number
}

const EARTH_RADIUS_M = 6371000
const rad = (d: number) => (d * Math.PI) / 180
const deg = (r: number) => (r * 180) / Math.PI

export function metersBetween(a: LatLon, b: LatLon) {
  const h =
    Math.sin(rad(b.lat - a.lat) / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lon - a.lon) / 2) ** 2
  return EARTH_RADIUS_M * 2 * Math.asin(Math.sqrt(h))
}

/** The encoded polyline format used by routing services: 5 decimal places
 * (OpenRouteService, OSRM) or 6 (Valhalla). */
export function decodePolyline(encoded: string, precision = 5): LatLon[] {
  const factor = 10 ** precision
  const points: LatLon[] = []
  let index = 0
  let lat = 0
  let lon = 0
  while (index < encoded.length) {
    for (const axis of ["lat", "lon"] as const) {
      let result = 0
      let shift = 0
      let byte: number
      do {
        byte = encoded.charCodeAt(index++) - 63
        result |= (byte & 0x1f) << shift
        shift += 5
      } while (byte >= 0x20 && index < encoded.length + 1)
      const delta = result & 1 ? ~(result >> 1) : result >> 1
      if (axis === "lat") lat += delta
      else lon += delta
    }
    points.push({ lat: lat / factor, lon: lon / factor })
  }
  return points
}

export function buildPath(points: LatLon[]): RoutePath {
  const cumulative = [0]
  for (let i = 1; i < points.length; i++) cumulative.push(cumulative[i - 1] + metersBetween(points[i - 1], points[i]))
  return { points, cumulative, totalMeters: cumulative[cumulative.length - 1] ?? 0 }
}

// Local flat-earth projection around a reference point: accurate to well
// under a metre over the few hundred metres a segment spans.
function toXY(p: LatLon, ref: LatLon) {
  return { x: rad(p.lon - ref.lon) * Math.cos(rad(ref.lat)) * EARTH_RADIUS_M, y: rad(p.lat - ref.lat) * EARTH_RADIUS_M }
}

/** Where along the route a GPS point sits: the closest point on any segment.
 * Returns the distance from the start of the route, and how far off the road
 * the point is (a large `offRouteMeters` means the provider left the route). */
export function snapToPath(path: RoutePath, point: LatLon): { distance: number; offRouteMeters: number } {
  if (path.points.length < 2) return { distance: 0, offRouteMeters: Infinity }
  let best = { distance: 0, offRouteMeters: Infinity }
  for (let i = 0; i < path.points.length - 1; i++) {
    const a = path.points[i]
    const b = path.points[i + 1]
    const ab = toXY(b, a)
    const ap = toXY(point, a)
    const lengthSq = ab.x * ab.x + ab.y * ab.y
    const t = lengthSq === 0 ? 0 : Math.max(0, Math.min(1, (ap.x * ab.x + ap.y * ab.y) / lengthSq))
    const dx = ap.x - ab.x * t
    const dy = ap.y - ab.y * t
    const off = Math.hypot(dx, dy)
    if (off < best.offRouteMeters) {
      best = { offRouteMeters: off, distance: path.cumulative[i] + t * (path.cumulative[i + 1] - path.cumulative[i]) }
    }
  }
  return best
}

/** The point `distance` metres along the route, and the compass bearing (0 =
 * north) of the road there. */
export function pointAtDistance(path: RoutePath, distance: number): { point: LatLon; bearing: number } {
  const { points, cumulative } = path
  if (points.length === 0) return { point: { lat: 0, lon: 0 }, bearing: 0 }
  if (points.length === 1) return { point: points[0], bearing: 0 }
  const d = Math.max(0, Math.min(path.totalMeters, distance))
  let i = 1
  while (i < cumulative.length - 1 && cumulative[i] < d) i++
  const a = points[i - 1]
  const b = points[i]
  const span = cumulative[i] - cumulative[i - 1]
  const t = span === 0 ? 0 : (d - cumulative[i - 1]) / span
  const point = { lat: a.lat + (b.lat - a.lat) * t, lon: a.lon + (b.lon - a.lon) * t }
  const y = Math.sin(rad(b.lon - a.lon)) * Math.cos(rad(b.lat))
  const x = Math.cos(rad(a.lat)) * Math.sin(rad(b.lat)) - Math.sin(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.cos(rad(b.lon - a.lon))
  return { point, bearing: (deg(Math.atan2(y, x)) + 360) % 360 }
}

/** The part of the route still ahead, starting exactly at `distance`. */
export function remainingPath(path: RoutePath, distance: number): LatLon[] {
  const d = Math.max(0, Math.min(path.totalMeters, distance))
  const ahead = path.points.filter((_, i) => path.cumulative[i] > d)
  return [pointAtDistance(path, d).point, ...ahead]
}
