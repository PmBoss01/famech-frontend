"use client"

import { useRouter } from "next/navigation"
import { AlertTriangle, Clock, ShieldX } from "lucide-react"

import type { OwnerVerificationStatus, Role } from "@/lib/types"

// Full-bleed strip, styled as an actual warning (amber/red, not the brand
// green — green reads as "all good", the opposite of "you need to act") with
// a subtle attention pulse so it doesn't just blend into the page.
export function VerificationBanner({ status, role }: { status: OwnerVerificationStatus; role: Role }) {
  const router = useRouter()

  if (status === "approved") return null

  const consequence =
    role === "owner"
      ? "You can't request help until this is done"
      : "You won't be shown to car owners until this is done"

  const copy: Record<
    Exclude<OwnerVerificationStatus, "approved">,
    { icon: typeof AlertTriangle; title: string; body: string; tone: "amber" | "red"; cta: string | null }
  > = {
    unverified: {
      icon: AlertTriangle,
      title: "Action needed: verify your identity",
      body: `${consequence} — it only takes a minute.`,
      tone: "amber",
      cta: "Verify now",
    },
    pending: {
      icon: Clock,
      title: "Verification in progress",
      body: "Your documents are being reviewed — usually within 24 hours, at most 5 working days.",
      tone: "amber",
      cta: null,
    },
    rejected: {
      icon: ShieldX,
      title: "Action needed: verification was rejected",
      body: "Something wasn't right with your last submission — please re-upload your documents.",
      tone: "red",
      cta: "Fix now",
    },
  }
  const { icon: Icon, title, body, tone, cta } = copy[status]
  const toneClasses =
    tone === "red"
      ? "border-destructive/30 bg-destructive/10 text-destructive"
      : "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-400"

  return (
    <div className={`flex w-full items-center gap-3 border-y px-6 py-3 ${toneClasses}`}>
      <span
        className={`famech-warning-pulse flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${tone === "red" ? "bg-destructive/15" : "bg-amber-500/20"}`}
      >
        <Icon className="h-4.5 w-4.5" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-bold">{title}</p>
        <p className="truncate text-xs opacity-90">{body}</p>
      </div>
      {cta && (
        <button
          onClick={() => router.push(`/${role}/verification`)}
          className={`shrink-0 cursor-pointer rounded-lg px-3 py-1.5 text-xs font-bold text-white ${
            tone === "red" ? "bg-destructive hover:bg-destructive/90" : "bg-amber-600 hover:bg-amber-700"
          }`}
        >
          {cta}
        </button>
      )}
    </div>
  )
}
