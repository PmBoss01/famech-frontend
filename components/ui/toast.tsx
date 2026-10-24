"use client"

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react"
import { createPortal } from "react-dom"
import { CircleAlert, CircleCheck, Info, X } from "lucide-react"

import { cn } from "@/lib/utils"

type ToastKind = "success" | "error" | "info"

interface ToastItem {
  id: number
  kind: ToastKind
  title: string
  description?: string
}

interface ToastApi {
  success: (title: string, description?: string) => void
  error: (title: string, description?: string) => void
  info: (title: string, description?: string) => void
}

const ToastContext = createContext<ToastApi | null>(null)

const STYLES: Record<ToastKind, { icon: typeof Info; ring: string; iconBox: string }> = {
  success: { icon: CircleCheck, ring: "border-primary/30", iconBox: "bg-primary/15 text-primary" },
  error: { icon: CircleAlert, ring: "border-destructive/30", iconBox: "bg-destructive/10 text-destructive" },
  info: { icon: Info, ring: "border-border", iconBox: "bg-accent text-accent-foreground" },
}

// Errors stay a little longer — people need time to read what went wrong.
const DURATION: Record<ToastKind, number> = { success: 3500, info: 4500, error: 6000 }

function Toast({ item, onClose }: { item: ToastItem; onClose: () => void }) {
  const [paused, setPaused] = useState(false)
  const { icon: Icon, ring, iconBox } = STYLES[item.kind]

  useEffect(() => {
    if (paused) return
    const t = setTimeout(onClose, DURATION[item.kind])
    return () => clearTimeout(t)
  }, [paused, item.kind, onClose])

  return (
    <div
      role={item.kind === "error" ? "alert" : "status"}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className={cn(
        "famech-toast-in pointer-events-auto flex w-[min(92vw,360px)] items-start gap-3 rounded-xl border bg-card px-4 py-3.5 shadow-lg",
        ring
      )}
    >
      <span className={cn("mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full", iconBox)}>
        <Icon className="h-4 w-4" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold leading-snug">{item.title}</p>
        {item.description && <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">{item.description}</p>}
      </div>
      <button
        type="button"
        onClick={onClose}
        aria-label="Dismiss"
        className="-mr-1 flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  )
}

// Wraps the whole app (see app/layout.tsx): anything can call useToast() to
// show a message that slides in at the top-right and clears itself.
export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([])
  const [mounted, setMounted] = useState(false)
  const nextId = useRef(0)

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMounted(true)
  }, [])

  const dismiss = useCallback((id: number) => setItems((prev) => prev.filter((t) => t.id !== id)), [])

  const push = useCallback((kind: ToastKind, title: string, description?: string) => {
    const id = nextId.current++
    // Keep the stack short: the newest four.
    setItems((prev) => [...prev, { id, kind, title, description }].slice(-4))
  }, [])

  const api = useMemo<ToastApi>(
    () => ({
      success: (title, description) => push("success", title, description),
      error: (title, description) => push("error", title, description),
      info: (title, description) => push("info", title, description),
    }),
    [push]
  )

  return (
    <ToastContext.Provider value={api}>
      {children}
      {mounted &&
        createPortal(
          <div className="pointer-events-none fixed right-4 top-4 z-[2000] flex flex-col items-end gap-2.5 sm:right-6 sm:top-20">
            {items.map((item) => (
              <Toast key={item.id} item={item} onClose={() => dismiss(item.id)} />
            ))}
          </div>,
          document.body
        )}
    </ToastContext.Provider>
  )
}

export function useToast() {
  const ctx = useContext(ToastContext)
  if (!ctx) throw new Error("useToast must be used within ToastProvider")
  return ctx
}
