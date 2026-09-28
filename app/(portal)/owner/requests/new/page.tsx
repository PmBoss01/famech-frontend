"use client"

import { Suspense, useEffect } from "react"
import { useRouter } from "next/navigation"

import { RequestForm } from "@/components/forms/RequestForm"
import { TopBar } from "@/components/portal/TopBar"
import { me } from "@/lib/auth"

export default function NewRequestPage() {
  const router = useRouter()

  useEffect(() => {
    // BottomNav's "New request" tab links straight here, bypassing the
    // dashboard's own verification banner/CTA gating — this is the guard
    // that actually enforces it regardless of entry point.
    me().then((account) => {
      if (account.verification_status !== "approved") {
        router.replace("/owner/verification")
      }
    })
  }, [router])

  return (
    <div className="mx-auto max-w-2xl space-y-6 px-5 py-6 sm:px-8">
      <TopBar title="New request" />
      <p className="-mt-4 text-sm text-muted-foreground">
        Describe the problem and your location — nearby mechanics will be notified right away.
      </p>
      <Suspense fallback={null}>
        <RequestForm />
      </Suspense>
    </div>
  )
}
