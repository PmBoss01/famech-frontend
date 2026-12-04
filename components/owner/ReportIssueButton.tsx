"use client"

import { Suspense, useState } from "react"
import { useRouter } from "next/navigation"
import { ShieldCheck, Wrench } from "lucide-react"

import { RequestForm } from "@/components/forms/RequestForm"
import { useAccount } from "@/components/portal/AccountProvider"
import { Button } from "@/components/ui/button"
import { Modal } from "@/components/ui/modal"
import { OWNER_VERIFICATION_PATH, ownerMustVerify } from "@/lib/owner-access"
import type { OwnerVerificationStatus, ServiceCategory } from "@/lib/types"

const VERIFY_COPY: Record<Exclude<OwnerVerificationStatus, "approved">, { body: string; action: string }> = {
  unverified: {
    body: "Before you can ask for help, we need to confirm who you are. It only takes a minute.",
    action: "Verify now",
  },
  pending: {
    body: "Your verification is being reviewed. You can ask for help as soon as it's approved, usually within 24 hours.",
    action: "View status",
  },
  rejected: {
    body: "Something wasn't right with your last submission. Please upload your documents again to continue.",
    action: "Fix now",
  },
}

export function ReportIssueButton({ category }: { category: ServiceCategory }) {
  const router = useRouter()
  const { account } = useAccount()
  const [open, setOpen] = useState(false)
  const mustVerify = ownerMustVerify(account)

  function handleSuccess() {
    setOpen(false)
    router.push("/owner/requests")
  }

  function goVerify() {
    setOpen(false)
    router.push(OWNER_VERIFICATION_PATH)
  }

  const status = account && account.verification_status !== "approved" ? account.verification_status : "unverified"
  const copy = VERIFY_COPY[status]

  return (
    <>
      <Button onClick={() => setOpen(true)} className="gap-1.5">
        <Wrench className="h-4 w-4" />
        Report an issue
      </Button>

      {/* Unverified owners get the verification prompt instead of the form. */}
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={mustVerify ? "Verify your identity first" : "What's wrong?"}
      >
        {mustVerify ? (
          <div className="space-y-5">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-accent text-accent-foreground">
                <ShieldCheck className="h-5 w-5" />
              </span>
              <p className="text-sm leading-relaxed text-muted-foreground">{copy.body}</p>
            </div>
            <div className="flex gap-2">
              <Button type="button" variant="outline" className="flex-1" onClick={() => setOpen(false)}>
                Not now
              </Button>
              <Button type="button" className="flex-1" onClick={goVerify}>
                {copy.action}
              </Button>
            </div>
          </div>
        ) : (
          <Suspense fallback={null}>
            <RequestForm category={category} onSuccess={handleSuccess} />
          </Suspense>
        )}
      </Modal>
    </>
  )
}
