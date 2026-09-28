"use client"

import { Suspense, useState } from "react"
import { useRouter } from "next/navigation"
import { Wrench } from "lucide-react"

import { RequestForm } from "@/components/forms/RequestForm"
import { Button } from "@/components/ui/button"
import { Modal } from "@/components/ui/modal"
import type { ServiceCategory, ServiceRequest } from "@/lib/types"

export function ReportIssueButton({ category }: { category: ServiceCategory }) {
  const router = useRouter()
  const [open, setOpen] = useState(false)

  function handleSuccess(request: ServiceRequest) {
    setOpen(false)
    router.push(`/owner/requests/${request.id}`)
  }

  return (
    <>
      <Button onClick={() => setOpen(true)} className="gap-1.5">
        <Wrench className="h-4 w-4" />
        Report an issue
      </Button>

      <Modal open={open} onClose={() => setOpen(false)} title="What's wrong?">
        <Suspense fallback={null}>
          <RequestForm category={category} onSuccess={handleSuccess} />
        </Suspense>
      </Modal>
    </>
  )
}
