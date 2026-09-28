"use client"

import { useEffect, useRef, useState } from "react"
import { Loader2, MessageCircle, Send, X } from "lucide-react"

import { Button } from "@/components/ui/button"
import { listSupportMessages, sendSupportMessage } from "@/lib/support"
import { cn } from "@/lib/utils"
import type { SupportMessage } from "@/lib/types"

const TIME_FORMATTER = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit" })
const POLL_INTERVAL_MS = 8000

export function FloatingChatWidget() {
  const [open, setOpen] = useState(false)
  const [messages, setMessages] = useState<SupportMessage[] | null>(null)
  const [draft, setDraft] = useState("")
  const [sending, setSending] = useState(false)
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    let cancelled = false
    async function poll() {
      const data = await listSupportMessages()
      if (!cancelled) setMessages(data)
    }
    poll()
    const interval = setInterval(poll, POLL_INTERVAL_MS)
    return () => {
      cancelled = true
      clearInterval(interval)
    }
  }, [open])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: "end" })
  }, [messages])

  async function handleSend() {
    const body = draft.trim()
    if (!body) return
    setDraft("")
    setSending(true)
    try {
      const created = await sendSupportMessage(body)
      setMessages((prev) => (prev ? [...prev, created] : [created]))
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="fixed bottom-5 right-5 z-[900]">
      {open && (
        <div className="mb-3 flex h-[420px] w-[320px] flex-col overflow-hidden rounded-2xl border bg-card shadow-xl">
          <div
            className="flex items-center justify-between px-4 py-3 text-white"
            style={{ background: "linear-gradient(135deg, #059669, #34D399)" }}
          >
            <div>
              <p className="text-sm font-bold">FOMEC support</p>
              <p className="text-[11px] opacity-90">We usually reply within a day</p>
            </div>
            <button
              onClick={() => setOpen(false)}
              aria-label="Close chat"
              className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full hover:bg-white/15"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="flex-1 space-y-2.5 overflow-y-auto px-3 py-3">
            {messages === null && (
              <div className="flex h-full items-center justify-center">
                <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
              </div>
            )}

            {messages?.length === 0 && (
              <div className="flex h-full flex-col items-center justify-center gap-2 px-4 text-center">
                <p className="text-xs text-muted-foreground">
                  No messages yet. Tell us what&apos;s going on and we&apos;ll get back to you — or email{" "}
                  <a href="mailto:support@fomec.app" className="text-primary hover:underline">
                    support@fomec.app
                  </a>
                  .
                </p>
              </div>
            )}

            {messages?.map((message) => (
              <div key={message.id} className={cn("flex", message.sender === "user" ? "justify-end" : "justify-start")}>
                <div
                  className={cn(
                    "max-w-[80%] rounded-2xl px-3 py-2 text-xs leading-relaxed",
                    message.sender === "user"
                      ? "rounded-br-sm bg-primary text-primary-foreground"
                      : "rounded-bl-sm bg-secondary text-secondary-foreground"
                  )}
                >
                  <p className="whitespace-pre-wrap">{message.body}</p>
                  <p className={cn("mt-1 text-[10px] opacity-70")}>
                    {TIME_FORMATTER.format(new Date(message.created_at))}
                  </p>
                </div>
              </div>
            ))}
            <div ref={bottomRef} />
          </div>

          <div className="flex items-center gap-2 border-t p-2.5">
            <input
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault()
                  handleSend()
                }
              }}
              placeholder="Type a message…"
              className="h-9 flex-1 rounded-full border bg-background px-3.5 text-xs outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
            />
            <Button
              size="icon"
              className="h-9 w-9 shrink-0 rounded-full"
              disabled={sending || !draft.trim()}
              onClick={handleSend}
            >
              {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            </Button>
          </div>
        </div>
      )}
      <button
        onClick={() => setOpen((v) => !v)}
        aria-label={open ? "Close chat" : "Open chat"}
        className="flex h-[52px] w-[52px] cursor-pointer items-center justify-center rounded-full text-white shadow-lg transition-transform hover:scale-105"
        style={{ background: "linear-gradient(135deg, #059669, #34D399)" }}
      >
        {open ? <X className="h-5 w-5" /> : <MessageCircle className="h-5.5 w-5.5" />}
      </button>
    </div>
  )
}
