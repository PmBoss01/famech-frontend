"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { Check, Clock, Loader2, Mail, ShieldCheck, ShieldX, UserCheck } from "lucide-react"

import { useAccount } from "@/components/portal/AccountProvider"
import { VerificationForm } from "@/components/forms/VerificationForm"
import { cn } from "@/lib/utils"
import { getMyVerification, resubmitVerification, submitVerification } from "@/lib/verification"
import type { IdentityVerification, Role } from "@/lib/types"

const DATE_FORMATTER = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric" })

const REVIEW_WINDOW =
  "Most reviews are finished within 24 hours. Occasionally it can take longer — never more than 5 working days."

function Step({ state, label, detail }: { state: "done" | "active" | "todo"; label: string; detail: string }) {
  return (
    <li className="flex gap-3">
      <span
        className={cn(
          "relative z-10 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 text-xs font-bold",
          state === "done" && "border-primary bg-primary text-primary-foreground",
          state === "active" &&
            "famech-warning-pulse border-amber-500 bg-amber-500/15 text-amber-600 dark:text-amber-400",
          state === "todo" && "border-border bg-card text-muted-foreground"
        )}
      >
        {state === "done" ? (
          <Check className="h-3.5 w-3.5" />
        ) : state === "active" ? (
          <Clock className="h-3.5 w-3.5" />
        ) : null}
      </span>
      <div className="pb-5">
        <p className={cn("text-sm font-semibold", state === "todo" && "text-muted-foreground")}>{label}</p>
        <p className="text-xs text-muted-foreground">{detail}</p>
      </div>
    </li>
  )
}

function PendingCard({ verification }: { verification: IdentityVerification }) {
  return (
    <div className="overflow-hidden rounded-2xl border bg-card">
      <div
        className="px-8 py-8 text-center"
        style={{ background: "linear-gradient(135deg, rgba(217,119,6,0.14), rgba(245,158,11,0.04))" }}
      >
        <span className="famech-warning-pulse mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-amber-500/20 text-amber-600 dark:text-amber-400">
          <Clock className="h-7 w-7" />
        </span>
        <h2 className="mt-4 text-lg font-bold tracking-tight">Your documents are under review</h2>
        <p className="mx-auto mt-1.5 max-w-md text-sm leading-relaxed text-muted-foreground">{REVIEW_WINDOW}</p>
        <p className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 px-3 py-1 text-xs font-semibold text-amber-700 dark:text-amber-400">
          <Clock className="h-3.5 w-3.5" />
          Submitted {DATE_FORMATTER.format(new Date(verification.updated_at))}
        </p>
      </div>

      <div className="px-8 py-7">
        <ol className="relative before:absolute before:bottom-7 before:left-[13px] before:top-2 before:w-0.5 before:bg-border">
          <Step
            state="done"
            label="Documents submitted"
            detail="Your documents have been received."
          />
          <Step state="active" label="Review in progress" detail="A real person is checking your documents." />
          <Step state="todo" label="Decision" detail="You'll get an email the moment it's decided." />
        </ol>

        <div className="mt-2 flex items-start gap-2.5 rounded-xl bg-secondary px-4 py-3 text-xs text-muted-foreground">
          <Mail className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <p>
            You don&apos;t need to do anything else. Feel free to close this page — we&apos;ll email you with the
            outcome.
          </p>
        </div>
      </div>
    </div>
  )
}

function ApprovedCard({ verification, role }: { verification: IdentityVerification; role: Role }) {
  const router = useRouter()
  const perks =
    role === "owner"
      ? [
          "Request help from verified providers near you",
          "Your requests show providers you're a real, checked person",
          "A verified badge on your account",
        ]
      : [
          "Appear in car owners' nearby searches",
          "Receive and accept incoming job requests",
          "A verified badge on your business profile",
        ]

  return (
    <div className="overflow-hidden rounded-2xl border bg-card">
      <div
        className="relative px-8 py-9 text-center text-white"
        style={{ background: "linear-gradient(135deg, #047857 0%, #059669 55%, #34D399 130%)" }}
      >
        <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-white/20 ring-8 ring-white/10">
          <ShieldCheck className="h-8 w-8" />
        </span>
        <h2 className="mt-4 text-xl font-bold tracking-tight">You&apos;re verified</h2>
        <p className="mt-1 text-sm text-white/85">
          Identity confirmed
          {verification.reviewed_at && ` on ${DATE_FORMATTER.format(new Date(verification.reviewed_at))}`}
        </p>
      </div>

      <div className="px-8 py-7">
        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">What this unlocks</p>
        <ul className="mt-3 space-y-2.5">
          {perks.map((perk) => (
            <li key={perk} className="flex items-start gap-2.5 text-sm">
              <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary">
                <Check className="h-3 w-3" />
              </span>
              {perk}
            </li>
          ))}
        </ul>
        <button
          onClick={() => router.push(`/${role}/dashboard`)}
          className="mt-6 h-10 w-full cursor-pointer rounded-xl bg-primary text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90"
        >
          Back to dashboard
        </button>
      </div>
    </div>
  )
}

export function VerificationView({ role }: { role: Role }) {
  const { refreshAccount } = useAccount()
  const [verification, setVerification] = useState<IdentityVerification | null | undefined>(undefined)

  useEffect(() => {
    getMyVerification().then(setVerification)
  }, [])

  async function handleSubmit(formData: FormData) {
    const result = verification ? await resubmitVerification(formData) : await submitVerification(formData)
    setVerification(result)
    // The dashboard banner and sidebar read verification_status from the
    // shared account — refresh it so they show "in progress" immediately.
    await refreshAccount()
  }

  const intro =
    role === "owner"
      ? "Before you can request help, we need to confirm who you are — this protects both you and the providers who come to help."
      : "Before car owners can find and book you, we need to confirm who you are — this protects you and the people you help."

  return (
    <div className="mx-auto max-w-3xl space-y-5 px-5 py-6 sm:px-8">
      {verification === undefined && (
        <div className="flex justify-center py-16">
          <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
        </div>
      )}

      {verification === null && (
        <>
          <div className="relative overflow-hidden rounded-2xl border bg-gradient-to-br from-card to-accent/40 px-8 py-10">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/verification/ghana-id-hero.png"
              alt=""
              aria-hidden
              className="pointer-events-none absolute -right-4 -bottom-8 w-44 object-contain opacity-90 sm:-right-6 sm:-bottom-10 sm:w-64"
              style={{
                maskImage: "linear-gradient(130deg, transparent 8%, black 45%)",
                WebkitMaskImage: "linear-gradient(130deg, transparent 8%, black 45%)",
              }}
            />
            <div className="relative z-10 max-w-[68%] sm:max-w-[56%]">
              <span
                className="flex h-11 w-11 items-center justify-center rounded-2xl text-white shadow-md"
                style={{ background: "linear-gradient(135deg, #059669, #34D399)" }}
              >
                <UserCheck className="h-5 w-5" />
              </span>
              <h1 className="mt-3.5 text-xl font-bold tracking-tight">Verify your identity</h1>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                {intro} A real person reviews every submission — usually within 24 hours, and at most 5 working
                days.
              </p>
            </div>
          </div>
          <div className="rounded-2xl border bg-card px-8 py-10">
            <VerificationForm onSubmit={handleSubmit} role={role} />
          </div>
        </>
      )}

      {verification?.status === "pending" && <PendingCard verification={verification} />}

      {verification?.status === "approved" && <ApprovedCard verification={verification} role={role} />}

      {verification?.status === "rejected" && (
        <>
          <div className="flex flex-col items-center gap-3 rounded-2xl border border-destructive/30 bg-destructive/5 p-10 text-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-destructive/10 text-destructive">
              <ShieldX className="h-6 w-6" />
            </span>
            <h2 className="text-base font-bold text-destructive">Verification rejected</h2>
            {verification.rejection_reason && (
              <p className="text-sm text-muted-foreground">{verification.rejection_reason}</p>
            )}
            <p className="text-sm text-muted-foreground">
              Please re-upload clear photos of your documents. The new submission is reviewed within 24 hours (at
              most 5 working days).
            </p>
          </div>
          <div className="rounded-2xl border bg-card px-8 py-10">
            <VerificationForm onSubmit={handleSubmit} role={role} />
          </div>
        </>
      )}
    </div>
  )
}
