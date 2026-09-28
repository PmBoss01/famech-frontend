"use client"

import { AlertCircle, X } from "lucide-react"

// A dismissible top-of-form error banner, used for operation-level failures
// (wrong credentials, a failed submission) — as opposed to per-field
// validation hints, which stay as small inline text under their own input.
export function AuthError({ message, onDismiss }: { message: string; onDismiss: () => void }) {
  return (
    <div className="mb-4 flex items-start gap-2.5 rounded-xl border border-destructive/25 bg-destructive/10 px-3.5 py-3 text-sm text-destructive">
      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
      <p className="flex-1 leading-relaxed">{message}</p>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss"
        className="shrink-0 rounded-md p-0.5 text-destructive/70 transition-colors hover:bg-destructive/15 hover:text-destructive"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  )
}
