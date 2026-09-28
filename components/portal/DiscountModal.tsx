"use client"

import { useState } from "react"
import { Tag } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Modal } from "@/components/ui/modal"

export function DiscountModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [code, setCode] = useState("")
  const [message, setMessage] = useState<string | null>(null)

  function handleApply(e: React.FormEvent) {
    e.preventDefault()
    // Promo codes aren't wired up to anything real yet — this is here so the
    // flow exists and reads honestly, not pretending to apply a discount.
    setMessage("Promo codes are coming soon — this one hasn't been applied.")
  }

  return (
    <Modal
      open={open}
      onClose={() => {
        setMessage(null)
        setCode("")
        onClose()
      }}
      title="Discount"
    >
      <div className="flex flex-col items-center gap-3 text-center">
        <span className="flex h-11 w-11 items-center justify-center rounded-full bg-accent text-accent-foreground">
          <Tag className="h-5 w-5" />
        </span>
        <p className="text-sm text-muted-foreground">Have a promo code? Enter it below to get a discount.</p>
      </div>

      <form onSubmit={handleApply} className="mt-5 space-y-3">
        <div className="space-y-2 text-left">
          <Label htmlFor="promo_code">Promo code</Label>
          <Input
            id="promo_code"
            placeholder="e.g. FOMEC10"
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
          />
        </div>
        {message && <p className="text-xs text-muted-foreground">{message}</p>}
        <Button type="submit" className="w-full" disabled={!code}>
          Apply code
        </Button>
      </form>
    </Modal>
  )
}
