"use client"

import { useEffect, useState } from "react"
import { Loader2, MapPin } from "lucide-react"

import { Button } from "@/components/ui/button"

type PermState = "checking" | "granted" | "prompt" | "denied" | "unsupported"

// Browsers only show the native location-permission dialog in response to an
// actual getCurrentPosition()/watchPosition() call made from a user gesture —
// there's no way to proactively "turn it on" for someone. The Permissions API
// lets us at least read the current state without triggering that prompt, so
// we only show the banner (and only wire the prompt to its own button click)
// when it's genuinely needed.
export function LocationConsentBanner({
  onLocationResolved,
  onGranted,
}: {
  onLocationResolved: (lat: number, lon: number) => void
  // Fires only from the explicit "Turn on" click below — not from the silent
  // auto-resolve on mount when permission was already granted in an earlier
  // session. That distinction matters: it's what the account's stored
  // location_enabled preference syncs to, so a user who explicitly turns
  // location off again later doesn't get silently flipped back on just
  // because the browser permission itself is still granted.
  onGranted?: () => void
}) {
  const [permState, setPermState] = useState<PermState>("checking")
  const [requesting, setRequesting] = useState(false)

  useEffect(() => {
    // Reading browser-only APIs (geolocation/permissions) can't happen during
    // the server render, so this necessarily runs as a post-mount effect —
    // not a case the set-state-in-effect rule is meant to catch.
    if (!navigator.geolocation) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setPermState("unsupported")
      return
    }
    if (!navigator.permissions?.query) {
      // No Permissions API support — fall back to just showing the prompt banner.
      setPermState("prompt")
      return
    }
    navigator.permissions
      .query({ name: "geolocation" as PermissionName })
      .then((status) => {
        setPermState(status.state as PermState)
        status.onchange = () => setPermState(status.state as PermState)
        if (status.state === "granted") {
          navigator.geolocation.getCurrentPosition((position) => {
            onLocationResolved(position.coords.latitude, position.coords.longitude)
          })
        }
      })
      .catch(() => setPermState("prompt"))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  function requestLocation() {
    setRequesting(true)
    navigator.geolocation.getCurrentPosition(
      (position) => {
        onLocationResolved(position.coords.latitude, position.coords.longitude)
        onGranted?.()
        setPermState("granted")
        setRequesting(false)
      },
      () => {
        setPermState("denied")
        setRequesting(false)
      }
    )
  }

  if (permState === "checking" || permState === "granted") return null

  return (
    <div className="flex items-center gap-2.5 rounded-xl border border-primary/20 bg-accent/40 px-3 py-2">
      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-accent text-accent-foreground">
        <MapPin className="h-3.5 w-3.5" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-xs font-semibold">
          {permState === "denied"
            ? "Location blocked — enable it in browser settings."
            : permState === "unsupported"
              ? "Location isn't supported on this device."
              : "Turn on location to see nearby help."}
        </p>
      </div>
      {permState === "prompt" && (
        <Button size="xs" onClick={requestLocation} disabled={requesting}>
          {requesting && <Loader2 className="h-3 w-3 animate-spin" />}
          Turn on
        </Button>
      )}
    </div>
  )
}
