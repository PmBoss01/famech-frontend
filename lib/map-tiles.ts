import L from "leaflet"

/** Adds the OpenStreetMap tile layer. Dark mode is handled in globals.css
 * (per-tile CSS filter + a matching container background); the tile-gap fix
 * lives there too. Returns a cleanup function (kept for symmetry/callers). */
export function addThemedTiles(map: L.Map, options: L.TileLayerOptions = {}): () => void {
  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    attribution: "&copy; OpenStreetMap",
    maxZoom: 19,
    ...options,
  }).addTo(map)
  return () => {}
}
