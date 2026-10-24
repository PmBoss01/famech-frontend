"use client"

import { JobChat } from "@/components/chat/JobChat"
import { Modal } from "@/components/ui/modal"

// The conversation in a roomy dialog, opened from a "Chat" button next to the
// provider so it's one tap from anywhere.
export function ChatDialog({
  open,
  onClose,
  jobId,
  otherName,
  readOnly = false,
}: {
  open: boolean
  onClose: () => void
  jobId: string
  otherName?: string
  readOnly?: boolean
}) {
  return (
    <Modal open={open} onClose={onClose} title={`Chat${otherName ? ` with ${otherName}` : ""}`} size="lg">
      {open && <JobChat jobId={jobId} readOnly={readOnly} otherName={otherName} variant="full" />}
    </Modal>
  )
}
