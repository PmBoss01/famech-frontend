"use client"

import { useState } from "react"

import { Switch } from "@/components/ui/switch"
import { useToast } from "@/components/ui/toast"
import { updateProfile } from "@/lib/mechanics"
import { cn } from "@/lib/utils"

export function AvailabilityToggle({
  isAvailable,
  onChange,
}: {
  isAvailable: boolean
  onChange: (isAvailable: boolean) => void
}) {
  const toast = useToast()
  const [saving, setSaving] = useState(false)

  async function handleToggle(checked: boolean) {
    onChange(checked)
    setSaving(true)
    try {
      await updateProfile({ is_available: checked })
      if (checked) toast.success("You're available", "Nearby car owners can find you and send requests.")
      else toast.info("You're not accepting jobs", "You won't receive new requests until you switch back.")
    } catch {
      onChange(!checked)
      toast.error("Couldn't update your availability", "Please try again.")
    } finally {
      setSaving(false)
    }
  }

  return (
    <div
      className={cn(
        "flex items-center justify-between gap-4 rounded-2xl border px-5 py-4 transition-colors",
        isAvailable ? "border-primary/25 bg-accent/60" : "bg-card"
      )}
    >
      <div className="flex items-center gap-3.5">
        <span className="relative flex h-3 w-3 shrink-0">
          {isAvailable && <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-50" />}
          <span className={cn("relative inline-flex h-3 w-3 rounded-full", isAvailable ? "bg-primary" : "bg-muted-foreground/40")} />
        </span>
        <div>
          <label htmlFor="availability" className="text-sm font-bold">
            {isAvailable ? "You're available for jobs" : "You're not accepting jobs"}
          </label>
          <p className="text-xs text-muted-foreground">
            {isAvailable ? "Car owners near you can find you and send requests." : "Turn on to appear on the map and receive requests."}
          </p>
        </div>
      </div>
      <Switch id="availability" checked={isAvailable} onCheckedChange={handleToggle} disabled={saving} />
    </div>
  )
}
