"use client"

import { useState } from "react"
import { Check, Loader2 } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Modal } from "@/components/ui/modal"
import { Textarea } from "@/components/ui/textarea"
import { cn } from "@/lib/utils"

const OTHER = "Other"

const REASONS = [
  "Found another provider",
  "It's taking too long",
  "The problem fixed itself",
  "I no longer need help",
  "I entered the wrong location",
  "The price is too high",
  OTHER,
]

// Cancelling a request needs a reason — pick one of the usual ones or write
// your own. Providers who were asked (or already accepted) are told it's off.
export function CancelRequestModal({
  open,
  onClose,
  onConfirm,
  providerAccepted,
}: {
  open: boolean
  onClose: () => void
  onConfirm: (reason: string) => Promise<void>
  providerAccepted: boolean
}) {
  const [choice, setChoice] = useState<string | null>(null)
  const [custom, setCustom] = useState("")
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const reason = choice === OTHER ? custom.trim() : (choice ?? "")

  async function handleSubmit() {
    if (!reason) return
    setSubmitting(true)
    setError(null)
    try {
      await onConfirm(reason)
    } catch {
      setError("Couldn't cancel the request. Please try again.")
      setSubmitting(false)
    }
  }

  return (
    <Modal open={open} onClose={submitting ? () => {} : onClose} title="Cancel this request?">
      <div className="space-y-4">
        <p className="text-sm text-muted-foreground">
          {providerAccepted
            ? "A provider has already accepted and may be on the way. They'll be told you've cancelled."
            : "Providers we've contacted will be told you no longer need help."}{" "}
          Why are you cancelling?
        </p>

        <div className="space-y-1.5">
          {REASONS.map((r) => {
            const selected = choice === r
            return (
              <button
                key={r}
                type="button"
                onClick={() => setChoice(r)}
                className={cn(
                  "flex w-full cursor-pointer items-center justify-between rounded-xl border px-4 py-2.5 text-left text-sm transition-colors",
                  selected ? "border-primary bg-accent/50 font-semibold" : "hover:border-primary/40"
                )}
              >
                {r}
                {selected && <Check className="h-4 w-4 text-primary" />}
              </button>
            )
          })}
        </div>

        {choice === OTHER && (
          <Textarea
            autoFocus
            rows={3}
            maxLength={500}
            value={custom}
            onChange={(e) => setCustom(e.target.value)}
            placeholder="Tell us what happened…"
          />
        )}

        {error && <p className="text-xs text-destructive">{error}</p>}

        <div className="flex gap-2">
          <Button type="button" variant="outline" className="flex-1" onClick={onClose} disabled={submitting}>
            Keep request
          </Button>
          <Button
            type="button"
            variant="destructive"
            className="flex-1"
            onClick={handleSubmit}
            disabled={!reason || submitting}
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            Cancel request
          </Button>
        </div>
      </div>
    </Modal>
  )
}
