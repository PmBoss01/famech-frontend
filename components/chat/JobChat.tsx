"use client"

import { Fragment, useCallback, useEffect, useRef, useState } from "react"
import { Loader2, Maximize2, Send } from "lucide-react"

import { Modal } from "@/components/ui/modal"
import { listJobMessages, sendJobMessage } from "@/lib/chat"
import { cn } from "@/lib/utils"
import type { JobChatMessage } from "@/lib/types"

const TIME_FORMATTER = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit" })
const POLL_MS = 5000

function dayLabel(iso: string) {
  const d = new Date(iso)
  const today = new Date()
  const yesterday = new Date()
  yesterday.setDate(today.getDate() - 1)
  if (d.toDateString() === today.toDateString()) return "Today"
  if (d.toDateString() === yesterday.toDateString()) return "Yesterday"
  return d.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })
}

// WhatsApp-style bubbles: a soft green for what you send, white for what you
// receive, a little tail on the first bubble of each run, the time tucked into
// the corner, and a chat wallpaper behind. Dark mode gets WhatsApp's dark palette.
function Bubble({ message, first }: { message: JobChatMessage; first: boolean }) {
  const mine = message.is_mine
  return (
    <div className={cn("flex", mine ? "justify-end" : "justify-start", first ? "mt-2" : "mt-0.5")}>
      <div
        className={cn(
          "relative max-w-[82%] rounded-lg px-2.5 pb-1 pt-1.5 text-[14px] leading-snug shadow-[0_1px_0.5px_rgba(11,20,26,0.13)]",
          mine
            ? "bg-[#d9fdd3] text-[#111b21] dark:bg-[#005c4b] dark:text-[#e9edef]"
            : "bg-white text-[#111b21] dark:bg-[#202c33] dark:text-[#e9edef]",
          first && (mine ? "rounded-tr-none" : "rounded-tl-none")
        )}
      >
        {first && (
          <span
            aria-hidden
            className={cn(
              "absolute top-0 h-2.5 w-2.5",
              mine
                ? "-right-2 bg-[#d9fdd3] [clip-path:polygon(0_0,100%_0,0_100%)] dark:bg-[#005c4b]"
                : "-left-2 bg-white [clip-path:polygon(0_0,100%_0,100%_100%)] dark:bg-[#202c33]"
            )}
          />
        )}
        <span className="whitespace-pre-wrap break-words">{message.body}</span>
        {/* Invisible spacer keeps the last line clear of the time. */}
        <span className="inline-block w-12 align-bottom" aria-hidden />
        <span className="absolute bottom-1 right-2 text-[10.5px] text-[#667781] dark:text-[#8696a0]">
          {TIME_FORMATTER.format(new Date(message.created_at))}
        </span>
      </div>
    </div>
  )
}

// Chat between the car owner and the provider on one job. Polls while the
// tab is visible; read-only once the job is finished.
export function JobChat({
  jobId,
  readOnly = false,
  otherName,
  variant = "card",
}: {
  jobId: string
  readOnly?: boolean
  otherName?: string
  // "full" is the roomy version shown inside the expanded dialog.
  variant?: "card" | "full"
}) {
  const [expanded, setExpanded] = useState(false)
  const [messages, setMessages] = useState<JobChatMessage[] | null>(null)
  const [draft, setDraft] = useState("")
  const [sending, setSending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const lastCount = useRef(0)

  const load = useCallback(async () => {
    try {
      setMessages(await listJobMessages(jobId))
    } catch {
      setError("Couldn't load the conversation.")
    }
  }, [jobId])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load()
    const interval = setInterval(() => {
      if (document.visibilityState === "visible") load()
    }, POLL_MS)
    return () => clearInterval(interval)
  }, [load])

  // Stick to the newest message, but only scroll when something new arrives.
  useEffect(() => {
    if (!messages || messages.length === lastCount.current) return
    lastCount.current = messages.length
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight })
  }, [messages])

  async function handleSend(e: React.FormEvent) {
    e.preventDefault()
    const body = draft.trim()
    if (!body || sending) return
    setSending(true)
    setError(null)
    try {
      const sent = await sendJobMessage(jobId, body)
      setMessages((prev) => [...(prev ?? []), sent])
      setDraft("")
    } catch {
      setError("Couldn't send that message.")
    } finally {
      setSending(false)
    }
  }

  return (
    <div
      id={variant === "card" ? "job-chat" : undefined}
      className={cn("overflow-hidden rounded-2xl border bg-card", variant === "card" && "scroll-mt-24")}
    >
      {variant === "card" && (
        <div className="flex items-center gap-3 bg-[#f0f2f5] px-4 py-2.5 dark:bg-[#202c33]">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground">
            {otherName?.[0]?.toUpperCase() ?? "?"}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-[#111b21] dark:text-[#e9edef]">{otherName ?? "Chat"}</p>
            <p className="text-[11px] text-[#667781] dark:text-[#8696a0]">{readOnly ? "Job finished" : "Job chat"}</p>
          </div>
          <button
            type="button"
            onClick={() => setExpanded(true)}
            aria-label="Expand chat"
            title="Expand chat"
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-[#54656f] transition-colors hover:bg-black/5 dark:text-[#aebac1] dark:hover:bg-white/10"
          >
            <Maximize2 className="h-4 w-4" />
          </button>
        </div>
      )}

      <div
        ref={listRef}
        className={cn(
          "overflow-y-auto bg-[#efeae2] px-4 py-3 dark:bg-[#0b141a]",
          variant === "full" ? "h-[55vh]" : "h-72"
        )}
        style={{
          // A faint dotted wallpaper, like a chat app's background.
          backgroundImage: "radial-gradient(rgba(11,20,26,0.045) 1px, transparent 1px)",
          backgroundSize: "18px 18px",
        }}
      >
        {messages === null && !error && (
          <div className="flex h-full items-center justify-center">
            <Loader2 className="h-5 w-5 animate-spin text-[#667781]" />
          </div>
        )}
        {messages?.length === 0 && (
          <div className="flex h-full items-center justify-center">
            <p className="max-w-[260px] rounded-lg bg-[#fff5c4] px-3 py-2 text-center text-xs text-[#54656f] shadow-sm dark:bg-[#182229] dark:text-[#ffd279]">
              No messages yet. Say hello — share landmarks or anything that helps them find you.
            </p>
          </div>
        )}
        {messages?.map((m, i) => {
          const prev = messages[i - 1]
          const newDay = !prev || new Date(prev.created_at).toDateString() !== new Date(m.created_at).toDateString()
          const first = newDay || prev.is_mine !== m.is_mine
          return (
            <Fragment key={m.id}>
              {newDay && (
                <div className="my-2 flex justify-center">
                  <span className="rounded-lg bg-white px-3 py-1 text-[11.5px] font-medium text-[#54656f] shadow-sm dark:bg-[#182229] dark:text-[#8696a0]">
                    {dayLabel(m.created_at)}
                  </span>
                </div>
              )}
              <Bubble message={m} first={first} />
            </Fragment>
          )
        })}
      </div>

      {error && <p className="bg-[#f0f2f5] px-4 pt-2 text-xs text-destructive dark:bg-[#202c33]">{error}</p>}

      {readOnly ? (
        <p className="bg-[#f0f2f5] px-4 py-3 text-center text-xs text-[#667781] dark:bg-[#202c33] dark:text-[#8696a0]">
          This job is finished — the conversation is read-only.
        </p>
      ) : (
        <form onSubmit={handleSend} className="flex items-center gap-2 bg-[#f0f2f5] px-3 py-2.5 dark:bg-[#202c33]">
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            maxLength={1000}
            placeholder="Type a message"
            className="h-10 min-w-0 flex-1 rounded-full bg-white px-4 text-sm text-[#111b21] outline-none placeholder:text-[#667781] dark:bg-[#2a3942] dark:text-[#e9edef] dark:placeholder:text-[#8696a0]"
          />
          <button
            type="submit"
            aria-label="Send message"
            disabled={sending || !draft.trim()}
            className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full bg-primary text-primary-foreground shadow-sm transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
          </button>
        </form>
      )}

      {variant === "card" && (
        <Modal open={expanded} onClose={() => setExpanded(false)} title={`Chat${otherName ? ` with ${otherName}` : ""}`} size="lg">
          <JobChat jobId={jobId} readOnly={readOnly} otherName={otherName} variant="full" />
        </Modal>
      )}
    </div>
  )
}
