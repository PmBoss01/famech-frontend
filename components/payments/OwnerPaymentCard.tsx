"use client"

import { useState } from "react"
import { isAxiosError } from "axios"
import { Banknote, CheckCircle2, CreditCard, Loader2, ShieldCheck, Tag } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Modal } from "@/components/ui/modal"
import { useToast } from "@/components/ui/toast"
import { confirmCashPayment, payRequest } from "@/lib/requests"
import type { JobOfferSummary, ServiceRequest } from "@/lib/types"

// After the provider finishes, the owner settles up: in the app (card or Mobile
// Money, split automatically) or by confirming they paid the provider in cash.
export function OwnerPaymentCard({
  requestId,
  job,
  onUpdated,
}: {
  requestId: string
  job: JobOfferSummary
  onUpdated: (request: ServiceRequest) => void
}) {
  const toast = useToast()
  const [paying, setPaying] = useState(false)
  const [cashOpen, setCashOpen] = useState(false)
  const [cashAmount, setCashAmount] = useState(job.price ?? "")
  const [cashing, setCashing] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const amount = Number(job.price ?? 0)

  if (job.payment_state === "paid") {
    return (
      <div className="flex items-start gap-3 rounded-2xl border border-primary/30 bg-accent/50 px-6 py-5">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary">
          <CheckCircle2 className="h-5 w-5" />
        </span>
        <div>
          <p className="text-sm font-bold">Payment complete</p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            You paid GHS {amount.toFixed(2)} {job.payment_method === "cash" ? "in cash" : "in the app"} to{" "}
            {job.mechanic_name}.
          </p>
        </div>
      </div>
    )
  }

  async function handlePayInApp() {
    setError(null)
    setPaying(true)
    try {
      const { authorization_url } = await payRequest(requestId)
      window.location.href = authorization_url
    } catch (err) {
      toast.error(
        "Couldn't start the payment",
        isAxiosError(err) && err.response?.data?.detail ? err.response.data.detail : "Please try again."
      )
      setPaying(false)
    }
  }

  async function handleCash(e: React.FormEvent) {
    e.preventDefault()
    const value = Number(cashAmount)
    if (!Number.isFinite(value) || value < 1) {
      setError("Enter the amount you paid.")
      return
    }
    setError(null)
    setCashing(true)
    try {
      onUpdated(await confirmCashPayment(requestId, value))
      setCashOpen(false)
      toast.success("Cash payment recorded", `Thanks — we've noted GHS ${value.toFixed(2)} paid to ${job.mechanic_name}.`)
    } catch {
      toast.error("Couldn't record that", "Please try again.")
    } finally {
      setCashing(false)
    }
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-primary/30 bg-card">
      <div className="px-6 py-6" style={{ background: "linear-gradient(135deg, rgba(5,150,105,0.12), rgba(5,150,105,0.02))" }}>
        <p className="text-xs font-semibold uppercase tracking-wide text-primary">Job finished</p>
        <h2 className="mt-1 text-base font-bold">{job.mechanic_name} is asking for</h2>
        <p className="mt-1 text-3xl font-bold tracking-tight">GHS {amount.toFixed(2)}</p>
        {job.promo_preview && (
          <p className="mt-3 flex items-start gap-2 rounded-lg border border-primary/30 bg-card/80 px-3 py-2 text-xs">
            <Tag className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
            <span>
              <span className="font-mono font-bold">{job.promo_preview.code}</span> applied — FOMEC&apos;s fee on this job
              is reduced by <span className="font-semibold">GHS {job.promo_preview.discount}</span>. You still pay the
              same amount; the provider keeps more.
            </span>
          </p>
        )}
        <p className="mt-2 flex items-start gap-1.5 text-xs text-muted-foreground">
          <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
          This is the amount you agreed with the provider. FOMEC&apos;s service fee comes out of the provider&apos;s
          share — you pay nothing extra.
        </p>
      </div>

      <div className="space-y-2.5 px-6 py-5">
        {job.provider_payout_ready ? (
          <Button size="lg" className="w-full" disabled={paying} onClick={handlePayInApp}>
            {paying ? <Loader2 className="h-4 w-4 animate-spin" /> : <CreditCard className="h-4 w-4" />}
            Pay GHS {amount.toFixed(2)} in the app
          </Button>
        ) : (
          <p className="rounded-xl bg-secondary px-4 py-3 text-xs text-muted-foreground">
            {job.mechanic_name} hasn&apos;t set up in-app payments yet, so please pay them in cash.
          </p>
        )}
        <Button variant="outline" size="lg" className="w-full" onClick={() => setCashOpen(true)}>
          <Banknote className="h-4 w-4" />
          I paid cash
        </Button>
        <p className="text-center text-[11px] text-muted-foreground">
          Paying in the app is protected and gives you a receipt. Card and Mobile Money accepted.
        </p>
      </div>

      <Modal open={cashOpen} onClose={() => setCashOpen(false)} title="Confirm cash payment">
        <form onSubmit={handleCash} className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Tell us how much you handed {job.mechanic_name}. If it differs from GHS {amount.toFixed(2)}, our team may
            take a look.
          </p>
          <div className="space-y-2">
            <Label htmlFor="cash_amount">Amount paid (GHS)</Label>
            <Input
              id="cash_amount"
              type="number"
              inputMode="decimal"
              min={1}
              step="0.01"
              autoFocus
              value={cashAmount}
              onChange={(e) => setCashAmount(e.target.value)}
            />
          </div>
          {error && <p className="text-xs text-destructive">{error}</p>}
          <div className="flex gap-2">
            <Button type="button" variant="outline" className="flex-1" onClick={() => setCashOpen(false)} disabled={cashing}>
              Cancel
            </Button>
            <Button type="submit" className="flex-1" disabled={cashing}>
              {cashing && <Loader2 className="h-4 w-4 animate-spin" />}
              Confirm
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
