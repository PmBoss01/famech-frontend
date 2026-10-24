"use client"

import { useCallback, useEffect, useState } from "react"
import { isAxiosError } from "axios"
import { CheckCircle2, Clock, Loader2, Tag, XCircle } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Modal } from "@/components/ui/modal"
import { useToast } from "@/components/ui/toast"
import { listMyDiscounts, redeemCode, type Voucher } from "@/lib/promotions"
import { cn } from "@/lib/utils"

const DATE = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" })

function daysLeft(iso: string) {
  const days = Math.ceil((new Date(iso).getTime() - Date.now()) / 86_400_000)
  if (days <= 0) return "expires today"
  return days === 1 ? "1 day left" : `${days} days left`
}

function VoucherRow({ v }: { v: Voucher }) {
  const style = {
    active: { icon: Tag, box: "bg-primary/15 text-primary", badge: "bg-primary/10 text-primary", label: "Ready to use" },
    used: { icon: CheckCircle2, box: "bg-secondary text-muted-foreground", badge: "bg-secondary text-secondary-foreground", label: "Used" },
    expired: { icon: XCircle, box: "bg-destructive/10 text-destructive", badge: "bg-destructive/10 text-destructive", label: "Expired" },
  }[v.status]
  const Icon = style.icon

  return (
    <li className={cn("flex items-start gap-3 rounded-xl border px-4 py-3", v.status !== "active" && "opacity-80")}>
      <span className={cn("mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full", style.box)}>
        <Icon className="h-4 w-4" />
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <p className="font-mono text-sm font-bold tracking-wide">{v.code}</p>
          <span className={cn("rounded-full px-2 py-0.5 text-[10px] font-semibold", style.badge)}>{style.label}</span>
        </div>
        <p className="text-xs text-muted-foreground">{v.description || v.label}</p>
        <p className="mt-1 flex items-center gap-1 text-[11px] text-muted-foreground">
          <Clock className="h-3 w-3" />
          {v.status === "active" && `${daysLeft(v.expires_at)} · expires ${DATE.format(new Date(v.expires_at))}`}
          {v.status === "used" &&
            `Used ${v.used_at ? DATE.format(new Date(v.used_at)) : ""}${v.discount_applied ? ` · saved GHS ${Number(v.discount_applied).toFixed(2)} of FOMEC's fee` : ""}`}
          {v.status === "expired" && `Expired ${DATE.format(new Date(v.expires_at))} — it can't be used any more`}
        </p>
      </div>
    </li>
  )
}

export function DiscountModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const toast = useToast()
  const [code, setCode] = useState("")
  const [redeeming, setRedeeming] = useState(false)
  const [vouchers, setVouchers] = useState<Voucher[] | null>(null)

  const load = useCallback(() => {
    listMyDiscounts()
      .then(setVouchers)
      .catch(() => setVouchers([]))
  }, [])

  useEffect(() => {
    if (open) load()
  }, [open, load])

  async function handleRedeem(e: React.FormEvent) {
    e.preventDefault()
    if (!code.trim()) return
    setRedeeming(true)
    try {
      const v = await redeemCode(code)
      setCode("")
      toast.success("Code redeemed", `${v.label}. It'll be applied automatically on your next job.`)
      load()
    } catch (err) {
      const detail = isAxiosError(err) && typeof err.response?.data?.detail === "string" ? err.response.data.detail : null
      toast.error("Couldn't redeem that code", detail ?? "Please check it and try again.")
    } finally {
      setRedeeming(false)
    }
  }

  const active = vouchers?.filter((v) => v.status === "active") ?? []
  const past = vouchers?.filter((v) => v.status !== "active") ?? []

  return (
    <Modal
      open={open}
      onClose={() => {
        setCode("")
        onClose()
      }}
      title="Discounts"
    >
      <div className="flex flex-col items-center gap-3 text-center">
        <span className="flex h-11 w-11 items-center justify-center rounded-full bg-accent text-accent-foreground">
          <Tag className="h-5 w-5" />
        </span>
        <p className="text-sm text-muted-foreground">
          Got a promo code? Redeem it here. The discount comes off FOMEC&apos;s fee — what you pay the provider
          never changes.
        </p>
      </div>

      <form onSubmit={handleRedeem} className="mt-5 space-y-3">
        <div className="space-y-2 text-left">
          <Label htmlFor="promo_code">Promo code</Label>
          <div className="flex gap-2">
            <Input
              id="promo_code"
              placeholder="e.g. WELCOME10"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              autoComplete="off"
              className="font-mono tracking-wide"
            />
            <Button type="submit" disabled={!code.trim() || redeeming}>
              {redeeming && <Loader2 className="h-4 w-4 animate-spin" />}
              Redeem
            </Button>
          </div>
        </div>
      </form>

      <div className="mt-6 space-y-5">
        {vouchers === null && (
          <div className="flex justify-center py-4">
            <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
          </div>
        )}

        {vouchers && vouchers.length === 0 && (
          <p className="rounded-xl border border-dashed px-4 py-5 text-center text-xs text-muted-foreground">
            No discounts yet. Codes we send you appear in your notifications — copy one and redeem it above.
          </p>
        )}

        {active.length > 0 && (
          <section>
            <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-muted-foreground">Ready to use</h3>
            <ul className="space-y-2">
              {active.map((v) => (
                <VoucherRow key={v.id} v={v} />
              ))}
            </ul>
            <p className="mt-2 text-[11px] text-muted-foreground">
              Applied automatically the next time you pay for a job.
            </p>
          </section>
        )}

        {past.length > 0 && (
          <section>
            <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-muted-foreground">Used &amp; expired</h3>
            <ul className="space-y-2">
              {past.map((v) => (
                <VoucherRow key={v.id} v={v} />
              ))}
            </ul>
          </section>
        )}
      </div>
    </Modal>
  )
}
