"use client"

import { useRef, useState } from "react"
import dynamic from "next/dynamic"
import { LocateFixed, Loader2 } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

// Leaflet touches `window` at module-load time — client-only.
const LocationMap = dynamic(() => import("@/components/location/LocationMap").then((m) => m.LocationMap), {
  ssr: false,
  loading: () => <div className="h-full w-full animate-pulse bg-secondary" />,
})

export interface LocationValue {
  latitude: string
  longitude: string
  landmark: string
}

// Free OpenStreetMap reverse geocoder — used only to suggest a landmark/area
// name for the chosen point; failures are silent (the field stays editable).
async function suggestLandmark(lat: number, lon: number): Promise<string | null> {
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=17&lat=${lat}&lon=${lon}`
    )
    if (!res.ok) return null
    const data = (await res.json()) as { display_name?: string }
    if (!data.display_name) return null
    return data.display_name.split(",").slice(0, 3).join(",").trim()
  } catch {
    return null
  }
}

export function LocationPicker({
  value,
  onChange,
}: {
  value: LocationValue
  onChange: (value: LocationValue) => void
}) {
  const [locating, setLocating] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const hasCoordinates = Boolean(value.latitude && value.longitude)

  // Latest value for the async landmark lookup, plus the last landmark we
  // filled in ourselves — so a suggestion never overwrites what the user typed.
  const valueRef = useRef(value)
  valueRef.current = value // eslint-disable-line react-hooks/refs
  const autoLandmarkRef = useRef<string | null>(null)

  async function pick(lat: number, lon: number) {
    onChange({ ...valueRef.current, latitude: lat.toFixed(6), longitude: lon.toFixed(6) })

    const suggestion = await suggestLandmark(lat, lon)
    const current = valueRef.current
    const untouched = !current.landmark || current.landmark === autoLandmarkRef.current
    if (suggestion && untouched) {
      autoLandmarkRef.current = suggestion
      onChange({ ...current, landmark: suggestion })
    }
  }

  function useCurrentLocation() {
    if (!navigator.geolocation) {
      setError("Geolocation isn't available on this device.")
      return
    }
    setLocating(true)
    setError(null)
    navigator.geolocation.getCurrentPosition(
      (position) => {
        pick(position.coords.latitude, position.coords.longitude)
        setLocating(false)
      },
      () => {
        setError("Couldn't get your location. Tap the map to drop a pin instead.")
        setLocating(false)
      }
    )
  }

  return (
    <div className="space-y-3">
      <Label>Location</Label>

      <div className="relative h-[220px] overflow-hidden rounded-2xl border">
        <LocationMap
          lat={hasCoordinates ? Number(value.latitude) : null}
          lon={hasCoordinates ? Number(value.longitude) : null}
          onPick={pick}
        />
      </div>
      <p className="text-xs text-muted-foreground">
        Use your current location, then drag the pin or tap the map to fine-tune it.
      </p>

      <Button type="button" variant="outline" className="w-full" onClick={useCurrentLocation} disabled={locating}>
        {locating ? <Loader2 className="h-4 w-4 animate-spin" /> : <LocateFixed className="h-4 w-4" />}
        Use my current location
      </Button>
      {error && <p className="text-xs text-destructive">{error}</p>}

      {/* Set by the map — not hand-editable. */}
      <div className="grid grid-cols-2 gap-2">
        <Input placeholder="Latitude" value={value.latitude} disabled readOnly className="cursor-not-allowed" />
        <Input placeholder="Longitude" value={value.longitude} disabled readOnly className="cursor-not-allowed" />
      </div>
      <Input
        placeholder="Nearby landmark (e.g. near Shell station, East Legon)"
        value={value.landmark}
        onChange={(e) => onChange({ ...value, landmark: e.target.value })}
      />
    </div>
  )
}
