"use client"

import { useEffect, useMemo, useState } from "react"
import { isAxiosError } from "axios"
import { Check, Loader2, Plus } from "lucide-react"

import { Button } from "@/components/ui/button"
import { compressImage } from "@/lib/image"
import { cn } from "@/lib/utils"

function DocumentPicker({
  id,
  step,
  label,
  hint,
  file,
  onChange,
}: {
  id: string
  step: number
  label: string
  hint: string
  file: File | null
  onChange: (file: File) => void
}) {
  const [compressing, setCompressing] = useState(false)
  const url = useMemo(() => (file ? URL.createObjectURL(file) : null), [file])
  useEffect(() => () => { if (url) URL.revokeObjectURL(url) }, [url])

  async function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const picked = e.target.files?.[0]
    e.target.value = ""
    if (!picked) return
    setCompressing(true)
    try {
      onChange(await compressImage(picked))
    } finally {
      setCompressing(false)
    }
  }

  return (
    <div
      className={cn(
        "flex items-center gap-3.5 rounded-2xl border p-3.5 transition-colors",
        file ? "border-primary/30 bg-accent/30" : "bg-card"
      )}
    >
      <span
        className={cn(
          "flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold",
          file ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground"
        )}
      >
        {file ? <Check className="h-3.5 w-3.5" /> : step}
      </span>

      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold">{label}</p>
        <p className="truncate text-xs text-muted-foreground">{hint}</p>
      </div>

      {url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url} alt={label} className="h-12 w-16 shrink-0 rounded-lg border object-cover" />
      ) : (
        <label
          htmlFor={id}
          className="flex h-12 w-16 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-dashed text-muted-foreground hover:border-primary/50"
        >
          {compressing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
        </label>
      )}
      {url && (
        <label htmlFor={id} className="shrink-0 cursor-pointer text-xs font-medium text-primary hover:underline">
          Change
        </label>
      )}
      <input
        id={id}
        type="file"
        accept="image/*"
        capture="environment"
        className="sr-only"
        disabled={compressing}
        onChange={handleChange}
      />
    </div>
  )
}

export function VerificationForm({
  onSubmit,
}: {
  onSubmit: (formData: FormData) => Promise<void>
}) {
  const [ghanaCardFront, setGhanaCardFront] = useState<File | null>(null)
  const [ghanaCardBack, setGhanaCardBack] = useState<File | null>(null)
  const [driversLicence, setDriversLicence] = useState<File | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const uploadedCount = [ghanaCardFront, ghanaCardBack, driversLicence].filter(Boolean).length

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    if (!ghanaCardFront || !ghanaCardBack || !driversLicence) {
      setError("All three documents are required.")
      return
    }

    const formData = new FormData()
    formData.append("ghana_card_front", ghanaCardFront)
    formData.append("ghana_card_back", ghanaCardBack)
    formData.append("drivers_licence", driversLicence)

    setSubmitting(true)
    try {
      await onSubmit(formData)
    } catch (err) {
      if (isAxiosError(err) && err.response?.data) {
        const firstError = Object.values(err.response.data).flat()[0]
        setError(typeof firstError === "string" ? firstError : "Couldn't submit your documents. Please try again.")
      } else {
        setError("Couldn't submit your documents. Please try again.")
      }
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-xs font-semibold text-muted-foreground">Documents</p>
        <p className="text-xs font-semibold text-primary">{uploadedCount} of 3 uploaded</p>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-secondary">
        <div
          className="h-full rounded-full bg-primary transition-all duration-300"
          style={{ width: `${(uploadedCount / 3) * 100}%` }}
        />
      </div>

      <div className="space-y-2.5">
        <DocumentPicker
          id="ghana_card_front"
          step={1}
          label="Ghana Card — front"
          hint="Clear photo, all corners visible"
          file={ghanaCardFront}
          onChange={setGhanaCardFront}
        />
        <DocumentPicker
          id="ghana_card_back"
          step={2}
          label="Ghana Card — back"
          hint="Clear photo, all corners visible"
          file={ghanaCardBack}
          onChange={setGhanaCardBack}
        />
        <DocumentPicker
          id="drivers_licence"
          step={3}
          label="Driver's licence"
          hint="Clear photo, all corners visible"
          file={driversLicence}
          onChange={setDriversLicence}
        />
      </div>

      {error && <p className="text-sm text-destructive">{error}</p>}

      <Button type="submit" className="w-full" disabled={submitting}>
        {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
        Submit for review
      </Button>
    </form>
  )
}
