"use client"

import { useEffect, useState } from "react"
import { Loader2 } from "lucide-react"

import { RequestCard } from "@/components/cards/RequestCard"
import { listMyRequests } from "@/lib/requests"
import type { ServiceRequest } from "@/lib/types"

export default function OwnerHistoryPage() {
  const [requests, setRequests] = useState<ServiceRequest[] | null>(null)

  useEffect(() => {
    listMyRequests().then(setRequests)
  }, [])

  return (
    <div className="mx-auto max-w-2xl space-y-4 px-5 py-6 sm:px-8">
      <h1 className="text-2xl font-bold tracking-tight">History</h1>
      <p className="-mt-2 text-sm text-muted-foreground">Every request you&apos;ve made, in one place.</p>

      {requests === null && (
        <div className="flex justify-center py-16">
          <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
        </div>
      )}

      {requests?.length === 0 && (
        <p className="rounded-2xl border border-dashed p-10 text-center text-sm text-muted-foreground">
          No requests yet — once you report an issue, it&apos;ll show up here.
        </p>
      )}

      {requests?.map((request) => (
        <RequestCard key={request.id} request={request} />
      ))}
    </div>
  )
}
