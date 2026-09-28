"use client"

import { Mail, MessageCircle } from "lucide-react"

import { Modal } from "@/components/ui/modal"

const FAQS = [
  {
    q: "How long does it take to get matched?",
    a: "Usually within a minute or two, as long as there's a verified provider nearby and available.",
  },
  {
    q: "What if no one accepts my request?",
    a: "Try widening your search by switching category, or check back shortly — providers come online throughout the day.",
  },
  {
    q: "How do I get verified?",
    a: "Go to Verification in the sidebar and upload your Ghana Card (front and back) and driver's licence. A real person reviews it, usually within a day.",
  },
]

export function SupportModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Modal open={open} onClose={onClose} title="Support">
      <div className="space-y-5">
        <div className="space-y-3">
          {FAQS.map((item) => (
            <div key={item.q} className="rounded-xl border p-3.5">
              <p className="text-sm font-semibold">{item.q}</p>
              <p className="mt-1 text-xs text-muted-foreground">{item.a}</p>
            </div>
          ))}
        </div>

        <div className="space-y-2 border-t pt-4">
          <p className="text-xs font-semibold text-muted-foreground">Still need help?</p>
          <a href="mailto:support@fomec.app" className="flex items-center gap-2.5 text-sm hover:text-primary">
            <Mail className="h-4 w-4" />
            support@fomec.app
          </a>
          <div className="flex items-center gap-2.5 text-sm text-muted-foreground">
            <MessageCircle className="h-4 w-4" />
            Live chat — use the chat bubble in the corner
          </div>
        </div>
      </div>
    </Modal>
  )
}
