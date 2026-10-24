"use client"

import { useState } from "react"
import { isAxiosError } from "axios"
import { Loader2 } from "lucide-react"

import { LocationPicker, type LocationValue } from "@/components/location/LocationPicker"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Modal } from "@/components/ui/modal"
import { Textarea } from "@/components/ui/textarea"
import { useToast } from "@/components/ui/toast"
import { updateRequest } from "@/lib/requests"
import type { ServiceRequest } from "@/lib/types"

const MAX_DESCRIPTION = 200

// Fix a mistake after sending: the report, the vehicle, or where you are. The
// provider (if one has already taken the job) is shown that it was updated.
export function EditRequestModal({
  open,
  onClose,
  request,
  providerAccepted,
  onSaved,
}: {
  open: boolean
  onClose: () => void
  request: ServiceRequest
  providerAccepted: boolean
  onSaved: (request: ServiceRequest) => void
}) {
  const toast = useToast()
  const [description, setDescription] = useState(request.description)
  const [make, setMake] = useState(request.vehicle_make)
  const [model, setModel] = useState(request.vehicle_model)
  const [year, setYear] = useState(request.vehicle_year ? String(request.vehicle_year) : "")
  const [location, setLocation] = useState<LocationValue>({
    latitude: request.latitude,
    longitude: request.longitude,
    landmark: request.location_landmark,
  })
  const [saving, setSaving] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!description.trim()) {
      toast.error("Add a short report", "Say briefly what's wrong with the car.")
      return
    }
    setSaving(true)
    try {
      const updated = await updateRequest(request.id, {
        description: description.trim(),
        vehicle_make: make.trim(),
        vehicle_model: model.trim(),
        vehicle_year: year.length === 4 ? Number(year) : null,
        latitude: location.latitude,
        longitude: location.longitude,
        location_landmark: location.landmark,
      })
      onSaved(updated)
      toast.success(
        "Request updated",
        providerAccepted ? "Your provider will see that you changed it." : "Providers will see the new details."
      )
      onClose()
    } catch (err) {
      const first = isAxiosError(err) && err.response?.data ? Object.values(err.response.data).flat()[0] : null
      toast.error("Couldn't save your changes", typeof first === "string" ? first : "Please try again.")
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal open={open} onClose={saving ? () => {} : onClose} title="Edit your request">
      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="edit_description">What&apos;s wrong with the car?</Label>
            <span className={`text-xs tabular-nums ${description.length >= MAX_DESCRIPTION ? "font-semibold text-destructive" : "text-muted-foreground"}`}>
              {description.length} / {MAX_DESCRIPTION}
            </span>
          </div>
          <Textarea
            id="edit_description"
            rows={3}
            value={description}
            maxLength={MAX_DESCRIPTION}
            onChange={(e) => setDescription(e.target.value.slice(0, MAX_DESCRIPTION))}
          />
        </div>

        <div className="space-y-2">
          <Label>Your vehicle (optional)</Label>
          <div className="grid gap-2.5 sm:grid-cols-[1fr_1fr_90px]">
            <Input placeholder="Make" value={make} onChange={(e) => setMake(e.target.value)} maxLength={100} aria-label="Vehicle make" />
            <Input placeholder="Model" value={model} onChange={(e) => setModel(e.target.value)} maxLength={100} aria-label="Vehicle model" />
            <Input
              placeholder="Year"
              inputMode="numeric"
              value={year}
              onChange={(e) => setYear(e.target.value.replace(/\D/g, "").slice(0, 4))}
              aria-label="Vehicle year"
            />
          </div>
        </div>

        <LocationPicker value={location} onChange={setLocation} />

        {providerAccepted && (
          <p className="rounded-lg bg-secondary px-3 py-2 text-xs text-muted-foreground">
            A provider is already on the way — if you move the location, tell them in the chat too.
          </p>
        )}

        <div className="flex gap-2">
          <Button type="button" variant="outline" className="flex-1" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" className="flex-1" disabled={saving}>
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            Save changes
          </Button>
        </div>
      </form>
    </Modal>
  )
}
