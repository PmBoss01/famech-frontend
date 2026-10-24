"use client"

import { useState } from "react"
import { CheckCircle2, Loader2 } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

// Where the provider says what they charged. The price is agreed between them
// and the owner; FOMEC only takes its percentage of the final amount.
export function FinishJobCard({
  commissionPercent,
  onFinish,
}: {
  commissionPercent: number
  onFinish: (amount: number) => Promise<void>
}) {
  const [amount, setAmount] = useState("")
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const value = Number(amount)
  const valid = Number.isFinite(value) && value >= 1
  const fee = valid ? Math.round(value * commissionPercent) / 100 : 0
  const net = valid ? value - fee : 0

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!valid) {
      setError("Enter the amount you charged — at least GHS 1.")
      return
    }
    setError(null)
    setSubmitting(true)
    try {
      await onFinish(value)
    } catch {
      setError("Couldn't finish the job. Please try again.")
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="rounded-2xl border bg-card px-6 py-6">
      <h2 className="flex items-center gap-2 text-base font-bold">
        <CheckCircle2 className="h-4.5 w-4.5 text-primary" />
        Finished the job?
      </h2>
      <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
        Enter what you and the owner agreed. They&apos;ll be asked to pay it — in the app, or in cash.
      </p>

      <div className="mt-4 space-y-2">
        <Label htmlFor="final_amount">Amount charged (GHS)</Label>
        <div className="relative">
          <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm font-semibold text-muted-foreground">
            GHS
          </span>
          <Input
            id="final_amount"
            type="number"
            inputMode="decimal"
            min={1}
            step="0.01"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="pl-12"
            placeholder="0.00"
          />
        </div>
      </div>

      {valid && (
        <dl className="mt-4 space-y-1.5 rounded-xl bg-secondary px-4 py-3 text-xs">
          <div className="flex justify-between">
            <dt className="text-muted-foreground">Owner pays</dt>
            <dd className="font-semibold">GHS {value.toFixed(2)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-muted-foreground">FOMEC fee ({commissionPercent}%)</dt>
            <dd className="font-semibold">− GHS {fee.toFixed(2)}</dd>
          </div>
          <div className="flex justify-between border-t pt-1.5 text-sm">
            <dt className="font-semibold">You receive</dt>
            <dd className="font-bold text-primary">GHS {net.toFixed(2)}</dd>
          </div>
        </dl>
      )}

      {error && <p className="mt-3 text-xs text-destructive">{error}</p>}

      <Button type="submit" size="lg" className="mt-4 w-full" disabled={submitting}>
        {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
        Finish job &amp; request payment
      </Button>
    </form>
  )
}
