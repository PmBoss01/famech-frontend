"use client"

import { useCallback, useEffect, useState } from "react"
import Link from "next/link"
import { Activity, Loader2, Plus } from "lucide-react"

import { RequestCard } from "@/components/cards/RequestCard"
import { ChatDialog } from "@/components/chat/ChatDialog"
import { ConfirmModal } from "@/components/portal/ConfirmModal"
import { useToast } from "@/components/ui/toast"
import { Button } from "@/components/ui/button"
import { deleteRequest, listMyRequests } from "@/lib/requests"
import type { ServiceRequest } from "@/lib/types"

export default function ActiveRequestsPage() {
  const toast = useToast()
  const [requests, setRequests] = useState<ServiceRequest[] | null>(null)
  const [toDelete, setToDelete] = useState<ServiceRequest | null>(null)
  const [chat, setChat] = useState<{ jobId: string; name: string } | null>(null)

  const load = useCallback(async () => {
    try {
      const all = await listMyRequests()
      setRequests(all.filter((r) => r.status === "pending" || r.status === "accepted"))
    } catch {
      setRequests((prev) => prev ?? [])
    }
  }, [])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load()
    // Keep statuses live — a provider accepting should show up without a reload.
    const interval = setInterval(() => {
      if (document.visibilityState === "visible") load()
    }, 8000)
    return () => clearInterval(interval)
  }, [load])

  async function handleDelete() {
    if (!toDelete) return
    try {
      await deleteRequest(toDelete.id)
      setRequests((prev) => prev?.filter((r) => r.id !== toDelete.id) ?? prev)
      toast.success("Request deleted", "It's been removed from your requests.")
    } catch {
      toast.error("Couldn't delete this request", "Please try again.")
    }
    setToDelete(null)
  }

  return (
    <div className="mx-auto max-w-3xl space-y-4 px-5 pb-6 pt-8 sm:px-8 sm:pt-10">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Active requests</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Requests that are still waiting for a provider or in progress.
          </p>
        </div>
        <Button size="sm" nativeButton={false} render={<Link href="/owner/requests/new" />}>
          <Plus className="h-4 w-4" />
          New request
        </Button>
      </div>

      {requests === null && (
        <div className="flex justify-center py-16">
          <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
        </div>
      )}

      {requests?.length === 0 && (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed bg-card px-6 py-14 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-accent text-accent-foreground">
            <Activity className="h-5 w-5" />
          </span>
          <p className="text-sm font-semibold">No active requests</p>
          <p className="max-w-xs text-xs text-muted-foreground">
            When you ask for help it&apos;ll appear here while it&apos;s being handled. Finished requests move to History.
          </p>
        </div>
      )}

      {requests?.map((request) => (
        <RequestCard key={request.id} request={request} onExpire={load} onDelete={setToDelete} onChat={(jobId, name) => setChat({ jobId, name })} />
      ))}
      <ConfirmModal
        open={toDelete !== null}
        onClose={() => setToDelete(null)}
        onConfirm={handleDelete}
        title="Delete this request?"
        body="It will be removed from your requests. This can't be undone."
        confirmLabel="Delete"
      />
      {chat && <ChatDialog open onClose={() => setChat(null)} jobId={chat.jobId} otherName={chat.name} />}
    </div>
  )
}
