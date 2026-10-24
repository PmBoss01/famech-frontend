import Link from "next/link"
import { Banknote, Clock, CreditCard, TriangleAlert } from "lucide-react"

import type { Job } from "@/lib/types"

// What happened to the money on a finished job, from the provider's side.
export function ProviderPaymentStatus({ job }: { job: Job }) {
  const amount = Number(job.settled_amount ?? job.price ?? 0)
  const fee = Number(job.commission_amount ?? 0)
  const pct = job.commission_percent
  const discount = Number(job.discount_amount ?? 0)

  if (job.payment_state === "awaiting") {
    return (
      <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 px-6 py-5">
        <p className="flex items-center gap-2 text-sm font-bold text-amber-800 dark:text-amber-300">
          <Clock className="h-4 w-4" />
          Waiting for the owner to pay
        </p>
        <p className="mt-1 text-xs leading-relaxed text-amber-800/90 dark:text-amber-300/90">
          You charged <span className="font-semibold">GHS {Number(job.price).toFixed(2)}</span>. The owner has been
          asked to pay it in the app or confirm they paid cash.
        </p>
      </div>
    )
  }

  if (job.payment_state === "paid" && job.payment_method === "in_app") {
    return (
      <div className="rounded-2xl border border-primary/30 bg-accent/50 px-6 py-5">
        <p className="flex items-center gap-2 text-sm font-bold text-primary">
          <CreditCard className="h-4 w-4" />
          Paid in the app
        </p>
        <dl className="mt-3 space-y-1.5 text-xs">
          <div className="flex justify-between">
            <dt className="text-muted-foreground">Owner paid</dt>
            <dd className="font-semibold">GHS {amount.toFixed(2)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-muted-foreground">FOMEC fee ({pct}%)</dt>
            <dd className="font-semibold">− GHS {fee.toFixed(2)}</dd>
          </div>
          {discount > 0 && (
            <p className="text-[11px] text-primary">The owner&apos;s promo code reduced FOMEC&apos;s fee by GHS {discount.toFixed(2)}.</p>
          )}
          <div className="flex justify-between border-t pt-1.5 text-sm">
            <dt className="font-semibold">Sent to your Mobile Money</dt>
            <dd className="font-bold text-primary">GHS {(amount - fee).toFixed(2)}</dd>
          </div>
        </dl>
        <p className="mt-2 text-[11px] text-muted-foreground">Any commission you owed from cash jobs is taken out of this first.</p>
      </div>
    )
  }

  if (job.payment_state === "paid" && job.payment_method === "cash") {
    return (
      <div className="space-y-3">
        <div className="rounded-2xl border bg-card px-6 py-5">
          <p className="flex items-center gap-2 text-sm font-bold">
            <Banknote className="h-4 w-4 text-primary" />
            Paid in cash
          </p>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
            You collected GHS {amount.toFixed(2)} directly. FOMEC&apos;s {pct}% (GHS {fee.toFixed(2)}) has been added to
            what you owe{discount > 0 ? ` (reduced by GHS ${discount.toFixed(2)} thanks to the owner's promo code)` : ""} — settle it on your{" "}
            <Link href="/mechanic/earnings" className="font-semibold text-primary hover:underline">
              Earnings page
            </Link>
            .
          </p>
        </div>
        {job.amount_disputed && (
          <div className="flex items-start gap-2.5 rounded-2xl border border-amber-500/30 bg-amber-500/10 px-5 py-4 text-xs text-amber-800 dark:text-amber-300">
            <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" />
            <p>
              The owner reported a different amount than you did, so the higher figure is used for the commission and
              our team may review it.
            </p>
          </div>
        )}
      </div>
    )
  }

  return null
}
