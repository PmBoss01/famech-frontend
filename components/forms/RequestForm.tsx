"use client"

import { useEffect, useMemo, useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { isAxiosError } from "axios"
import { Loader2, Plus, X } from "lucide-react"

import { AudioRecorder } from "@/components/audio/AudioRecorder"
import { LocationPicker, type LocationValue } from "@/components/location/LocationPicker"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { useToast } from "@/components/ui/toast"
import { compressImage } from "@/lib/image"
import { createRequest } from "@/lib/requests"
import type { ServiceCategory, ServiceRequest } from "@/lib/types"

const MAX_PHOTOS = 6
// A short summary, not an essay — the provider reads the photos and voice note for detail.
const MAX_DESCRIPTION = 200

const CATEGORY_LABELS: Record<ServiceCategory, string> = {
  mechanic: "Mechanic",
  vulcanizer: "Vulcanizer",
  towing: "Towing",
}

export function RequestForm({
  category: categoryProp,
  onSuccess,
}: {
  // Standalone page usage reads the category from the URL (?category=...);
  // modal usage (no URL to carry state) passes it directly as a prop instead.
  category?: ServiceCategory
  onSuccess?: (request: ServiceRequest) => void
} = {}) {
  const router = useRouter()
  const toast = useToast()
  const searchParams = useSearchParams()
  const category = categoryProp ?? (searchParams.get("category") as ServiceCategory | null) ?? "mechanic"
  const [description, setDescription] = useState("")
  const [location, setLocation] = useState<LocationValue>({ latitude: "", longitude: "", landmark: "" })
  const [vehicleMake, setVehicleMake] = useState("")
  const [vehicleModel, setVehicleModel] = useState("")
  const [vehicleYear, setVehicleYear] = useState("")
  const [photos, setPhotos] = useState<File[]>([])
  const [compressingPhoto, setCompressingPhoto] = useState(false)
  const [audio, setAudio] = useState<File | null>(null)
  const [submitting, setSubmitting] = useState(false)

  // One preview URL per chosen photo, released when the set changes.
  const photoUrls = useMemo(() => photos.map((f) => URL.createObjectURL(f)), [photos])
  useEffect(() => () => photoUrls.forEach((u) => URL.revokeObjectURL(u)), [photoUrls])

  async function handlePhotoChange(e: React.ChangeEvent<HTMLInputElement>) {
    const picked = Array.from(e.target.files ?? [])
    e.target.value = ""
    if (picked.length === 0) return

    const room = MAX_PHOTOS - photos.length
    if (picked.length > room) toast.info("Photo limit reached", `You can attach up to ${MAX_PHOTOS} photos.`)
    setCompressingPhoto(true)
    try {
      // Phone cameras routinely produce photos well over the backend's 5MB
      // cap, and patchy roadside data makes a large upload slow anyway — so
      // compress before it ever leaves the device rather than surface a
      // server-side size error after the fact.
      const compressed = await Promise.all(picked.slice(0, room).map((f) => compressImage(f)))
      setPhotos((prev) => [...prev, ...compressed])
    } catch {
      toast.error("Couldn't process that photo", "Try a different one.")
    } finally {
      setCompressingPhoto(false)
    }
  }

  function removePhoto(index: number) {
    setPhotos((prev) => prev.filter((_, i) => i !== index))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()

    if (!location.latitude || !location.longitude) {
      toast.error("Location needed", "Tap \"Use my current location\" so nearby providers can be matched.")
      return
    }

    const formData = new FormData()
    formData.append("service_category", category)
    formData.append("description", description)
    formData.append("latitude", location.latitude)
    formData.append("longitude", location.longitude)
    formData.append("location_landmark", location.landmark)
    photos.forEach((p) => formData.append("photos", p))
    if (vehicleMake.trim()) formData.append("vehicle_make", vehicleMake.trim())
    if (vehicleModel.trim()) formData.append("vehicle_model", vehicleModel.trim())
    if (vehicleYear.length === 4) formData.append("vehicle_year", vehicleYear)
    if (audio) formData.append("audio", audio)

    setSubmitting(true)
    try {
      const request = await createRequest(formData)
      toast.success("Request sent", "We're contacting providers near you now.")
      if (onSuccess) {
        onSuccess(request)
      } else {
        router.push("/owner/requests")
      }
    } catch (err) {
      if (isAxiosError(err) && err.response?.status === 409) {
        router.push("/owner/verification")
        return
      }
      if (isAxiosError(err) && err.response?.data) {
        const firstError = Object.values(err.response.data).flat()[0]
        toast.error("Couldn't send your request", typeof firstError === "string" ? firstError : "Please try again.")
      } else {
        toast.error("Couldn't send your request", "Please try again.")
      }
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <span className="inline-flex w-fit items-center rounded-full bg-accent px-3 py-1 text-xs font-semibold text-accent-foreground">
        {CATEGORY_LABELS[category]} request
      </span>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label htmlFor="description">What&apos;s wrong with the car?</Label>
          <span
            className={`text-xs tabular-nums ${description.length >= MAX_DESCRIPTION ? "font-semibold text-destructive" : "text-muted-foreground"}`}
          >
            {description.length} / {MAX_DESCRIPTION}
          </span>
        </div>
        <Textarea
          id="description"
          placeholder="A short summary, e.g. Car won't start, clicking noise when I turn the key"
          value={description}
          onChange={(e) => setDescription(e.target.value.slice(0, MAX_DESCRIPTION))}
          maxLength={MAX_DESCRIPTION}
          required
          rows={3}
        />
        <p className="text-xs text-muted-foreground">
          Keep it short — add photos or a voice note below if you need to show more.
        </p>
      </div>

      <div className="space-y-2">
        <Label>Your vehicle (optional)</Label>
        <p className="text-xs text-muted-foreground">
          Helps the provider bring the right tools or parts before they arrive.
        </p>
        <div className="grid gap-2.5 sm:grid-cols-[1fr_1fr_110px]">
          <Input
            placeholder="Make, e.g. Toyota"
            value={vehicleMake}
            onChange={(e) => setVehicleMake(e.target.value)}
            maxLength={100}
            aria-label="Vehicle make"
          />
          <Input
            placeholder="Model, e.g. Corolla"
            value={vehicleModel}
            onChange={(e) => setVehicleModel(e.target.value)}
            maxLength={100}
            aria-label="Vehicle model"
          />
          <Input
            placeholder="Year"
            inputMode="numeric"
            value={vehicleYear}
            onChange={(e) => setVehicleYear(e.target.value.replace(/\D/g, "").slice(0, 4))}
            aria-label="Vehicle year"
          />
        </div>
      </div>

      <LocationPicker value={location} onChange={setLocation} />

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label htmlFor="photo">Photos (optional)</Label>
          <span className="text-xs text-muted-foreground">
            {photos.length} of {MAX_PHOTOS}
          </span>
        </div>
        <div className="flex flex-wrap gap-2.5">
          {photoUrls.map((url, i) => (
            <div key={url} className="group relative h-[76px] w-[76px]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={url} alt={`Fault photo ${i + 1}`} className="h-full w-full rounded-xl border object-cover" />
              <button
                type="button"
                onClick={() => removePhoto(i)}
                aria-label={`Remove photo ${i + 1}`}
                className="absolute -right-1.5 -top-1.5 flex h-6 w-6 cursor-pointer items-center justify-center rounded-full border-2 border-card bg-destructive text-white shadow transition-transform hover:scale-110"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
          {photos.length < MAX_PHOTOS && (
            <label
              htmlFor="photo"
              className="flex h-[76px] w-[76px] cursor-pointer flex-col items-center justify-center gap-0.5 rounded-xl border border-dashed text-muted-foreground transition-colors hover:border-primary/50 hover:text-foreground"
            >
              {compressingPhoto ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-5 w-5" />}
              <span className="text-[10px] font-medium">Add</span>
            </label>
          )}
        </div>
        {photos.length > 1 && (
          <button
            type="button"
            onClick={() => setPhotos([])}
            className="cursor-pointer text-xs font-semibold text-destructive hover:underline"
          >
            Remove all photos
          </button>
        )}
        <input
          id="photo"
          type="file"
          accept="image/*"
          multiple
          className="sr-only"
          disabled={compressingPhoto}
          onChange={handlePhotoChange}
        />
      </div>

      <AudioRecorder onChange={setAudio} />

      <Button type="submit" className="w-full" disabled={submitting || compressingPhoto}>
        {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
        Find {CATEGORY_LABELS[category].toLowerCase()} help
      </Button>
    </form>
  )
}
