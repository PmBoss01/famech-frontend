"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { Clock, Loader2, ShieldCheck, ShieldX, UserCheck } from "lucide-react"

import { VerificationForm } from "@/components/forms/VerificationForm"
import { getMyVerification, resubmitVerification, submitVerification } from "@/lib/verification"
import type { IdentityVerification } from "@/lib/types"

export default function OwnerVerificationPage() {
  const router = useRouter()
  const [verification, setVerification] = useState<IdentityVerification | null | undefined>(undefined)

  useEffect(() => {
    getMyVerification().then(setVerification)
  }, [])

  async function handleSubmit(formData: FormData) {
    const result = verification ? await resubmitVerification(formData) : await submitVerification(formData)
    setVerification(result)
  }

  return (
    <div className="mx-auto max-w-2xl space-y-5 px-5 py-6 sm:px-8">
      {verification === undefined && (
        <div className="flex justify-center py-16">
          <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
        </div>
      )}

      {verification === null && (
        <>
          <div className="relative overflow-hidden rounded-2xl border bg-gradient-to-br from-card to-accent/40 p-8">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/verification/ghana-id-hero.png"
              alt=""
              aria-hidden
              className="pointer-events-none absolute -right-6 top-1/2 w-28 -translate-y-1/2 object-contain opacity-95 sm:w-40"
            />
            <div className="relative z-10 max-w-[72%] sm:max-w-[65%]">
              <span
                className="flex h-11 w-11 items-center justify-center rounded-2xl text-white shadow-md"
                style={{ background: "linear-gradient(135deg, #059669, #34D399)" }}
              >
                <UserCheck className="h-5 w-5" />
              </span>
              <h1 className="mt-3.5 text-xl font-bold tracking-tight">Verify your identity</h1>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                Before you can request help, we need to confirm who you are — this protects both you and the
                providers who come to help. A real person reviews every submission, usually within a day.
              </p>
            </div>
          </div>
          <div className="rounded-2xl border bg-card p-8">
            <VerificationForm onSubmit={handleSubmit} />
          </div>
        </>
      )}

      {verification?.status === "pending" && (
        <div className="flex flex-col items-center gap-3 rounded-2xl border bg-card p-10 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400">
            <Clock className="h-6 w-6" />
          </span>
          <h2 className="text-base font-bold">Under review</h2>
          <p className="text-sm text-muted-foreground">
            We&apos;ve got your documents and someone&apos;s reviewing them. This usually doesn&apos;t take long —
            check back soon.
          </p>
        </div>
      )}

      {verification?.status === "approved" && (
        <div className="flex flex-col items-center gap-3 rounded-2xl border bg-card p-10 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-primary/15 text-primary">
            <ShieldCheck className="h-6 w-6" />
          </span>
          <h2 className="text-base font-bold">You&apos;re verified</h2>
          <p className="text-sm text-muted-foreground">You can now request help from nearby providers.</p>
          <button
            onClick={() => router.push("/owner/dashboard")}
            className="mt-2 text-sm font-medium text-primary hover:underline"
          >
            Back to dashboard
          </button>
        </div>
      )}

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
            <p className="text-sm text-muted-foreground">Please re-upload clear photos of your documents.</p>
          </div>
          <div className="rounded-2xl border bg-card p-8">
            <VerificationForm onSubmit={handleSubmit} />
          </div>
        </>
      )}
    </div>
  )
}
