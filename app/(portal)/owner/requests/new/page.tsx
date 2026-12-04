"use client"

import { Suspense, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Loader2 } from "lucide-react"

import { RequestForm } from "@/components/forms/RequestForm"
import { useAccount } from "@/components/portal/AccountProvider"
import { TopBar } from "@/components/portal/TopBar"
import { me } from "@/lib/auth"
import { OWNER_VERIFICATION_PATH, ownerMustVerify } from "@/lib/owner-access"

export default function NewRequestPage() {
  const router = useRouter()
  const { account, setAccount } = useAccount()
  const blocked = ownerMustVerify(account)

  useEffect(() => {
    // The nav links already send unverified owners straight to verification;
    // this covers anyone who lands here another way (a typed or saved URL).
    // The form is never rendered while the account is unknown or unverified,
    // so there's no flash of it before the redirect. The account is re-read
    // once first, in case it was approved since this tab loaded.
    if (!blocked) return
    me()
      .then((fresh) => {
        setAccount(fresh)
        if (ownerMustVerify(fresh)) router.replace(OWNER_VERIFICATION_PATH)
      })
      .catch(() => router.replace(OWNER_VERIFICATION_PATH))
  }, [blocked, router, setAccount])

  if (account === null || blocked) {
    return (
      <div className="flex justify-center py-24" role="status" aria-label="Checking your verification">
        <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6 px-5 py-6 sm:px-8">
      <TopBar title="New request" />
      <p className="-mt-4 text-sm text-muted-foreground">
        Describe the problem and your location — nearby mechanics will be notified right away.
      </p>
      <div className="rounded-2xl border bg-card px-6 py-7 shadow-sm sm:px-8 sm:py-9">
        <Suspense fallback={null}>
          <RequestForm />
        </Suspense>
      </div>
    </div>
  )
}
