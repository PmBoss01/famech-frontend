"use client"

import { useEffect, useRef, useState } from "react"
import { Loader2, MessageCircle, Send, X } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { listGuestSupportMessages, sendGuestSupportMessage } from "@/lib/support"
import { cn } from "@/lib/utils"
import type { GuestSupportMessage } from "@/lib/types"

const TIME_FORMATTER = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit" })
const POLL_INTERVAL_MS = 8000
const TOKEN_KEY = "fomec_guest_chat_token"
const IDENTITY_KEY = "fomec_guest_chat_identity"

interface GuestIdentity {
  name: string
  email: string
}

function readStoredIdentity(): GuestIdentity | null {
  try {
    const raw = localStorage.getItem(IDENTITY_KEY)
    return raw ? (JSON.parse(raw) as GuestIdentity) : null
  } catch {
    return null
  }
}

function getOrCreateToken(): string {
  try {
    const existing = localStorage.getItem(TOKEN_KEY)
    if (existing) return existing
    const token = crypto.randomUUID()
    localStorage.setItem(TOKEN_KEY, token)
    return token
  } catch {
    return crypto.randomUUID()
  }
}

// Unauthenticated version of FloatingChatWidget for the marketing site —
// there's no logged-in account to identify the sender, so a short form
// collects a name + email once (kept in localStorage, same as the
// conversation token) before the chat panel itself opens.
export function LandingChatWidget() {
  const [open, setOpen] = useState(false)
  const [identity, setIdentity] = useState<GuestIdentity | null>(null)
  const [nameInput, setNameInput] = useState("")
  const [emailInput, setEmailInput] = useState("")
  const [messages, setMessages] = useState<GuestSupportMessage[] | null>(null)
  const [draft, setDraft] = useState("")
  const [sending, setSending] = useState(false)
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setIdentity(readStoredIdentity())
  }, [])

  useEffect(() => {
    if (!open || !identity) return
    let cancelled = false
    async function poll() {
      const data = await listGuestSupportMessages(getOrCreateToken())
      if (!cancelled) setMessages(data)
    }
    poll()
    const interval = setInterval(poll, POLL_INTERVAL_MS)
    return () => {
      cancelled = true
      clearInterval(interval)
    }
  }, [open, identity])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: "end" })
  }, [messages])

  function handleIdentitySubmit() {
    const name = nameInput.trim()
    const email = emailInput.trim()
    if (!name || !email) return
    const next = { name, email }
    setIdentity(next)
    try {
      localStorage.setItem(IDENTITY_KEY, JSON.stringify(next))
    } catch {
      // localStorage unavailable — the identity still works for this tab session
    }
  }

  async function handleSend() {
    if (!identity) return
    const body = draft.trim()
    if (!body) return
    setDraft("")
    setSending(true)
    try {
      const created = await sendGuestSupportMessage({
        conversationToken: getOrCreateToken(),
        guestName: identity.name,
        guestEmail: identity.email,
        body,
      })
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

          {!identity ? (
            <div className="flex flex-1 flex-col justify-center gap-3.5 p-4">
              <div>
                <p className="text-sm font-bold">Before we start</p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  You&apos;re not signed in, so tell us who you are — we&apos;ll use this to reply.
                </p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="guest_name" className="text-xs">
                  Name
                </Label>
                <Input
                  id="guest_name"
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  placeholder="Kofi Mensah"
                  className="h-9"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="guest_email" className="text-xs">
                  Email
                </Label>
                <Input
                  id="guest_email"
                  type="email"
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  placeholder="you@example.com"
                  className="h-9"
                />
              </div>
              <Button
                className="w-full"
                disabled={!nameInput.trim() || !emailInput.trim()}
                onClick={handleIdentitySubmit}
              >
                Start chat
              </Button>
            </div>
          ) : (
            <>
              <div className="flex-1 space-y-2.5 overflow-y-auto px-3 py-3">
                {messages === null && (
                  <div className="flex h-full items-center justify-center">
                    <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                  </div>
                )}

                {messages?.length === 0 && (
                  <div className="flex h-full flex-col items-center justify-center gap-2 px-4 text-center">
                    <p className="text-xs text-muted-foreground">
                      Hi {identity.name.split(" ")[0]} — ask us anything about FOMEC and we&apos;ll get back to you at{" "}
                      {identity.email}.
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
                      <p className="mt-1 text-[10px] opacity-70">{TIME_FORMATTER.format(new Date(message.created_at))}</p>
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
            </>
          )}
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
