"use client"

import { useEffect, useState } from "react"
import { createPortal } from "react-dom"
import { X } from "lucide-react"

export function Modal({
  open,
  onClose,
  title,
  children,
  size = "md",
}: {
  open: boolean
  onClose: () => void
  title: string
  children: React.ReactNode
  // "lg" is a roomier dialog (e.g. the expanded chat).
  size?: "md" | "lg"
}) {
  // Rendered via a portal straight onto <body> — previously this rendered
  // wherever its parent happened to be in the tree (e.g. inside the sidebar),
  // and while `fixed inset-0` should cover the viewport regardless, a portal
  // is the robust, guaranteed way to escape any ancestor's stacking context
  // rather than relying on z-index alone against every other fixed/sticky
  // element on the page (like the sticky top bar).
  const [mounted, setMounted] = useState(false)
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMounted(true)
  }, [])

  useEffect(() => {
    if (!open) return
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = "hidden"
    return () => {
      document.body.style.overflow = previousOverflow
    }
  }, [open])

  if (!open || !mounted) return null

  return createPortal(
    <div className="fixed inset-0 z-[1000] flex items-end justify-center bg-black/50 p-0 sm:items-center sm:p-4">
      <button aria-label="Close" onClick={onClose} className="absolute inset-0 cursor-default" />
      <div className={`relative max-h-[92vh] w-full ${size === "lg" ? "max-w-2xl" : "max-w-lg"} overflow-y-auto rounded-t-2xl bg-card p-6 shadow-xl sm:rounded-2xl`}>
        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-base font-bold">{title}</h2>
          <button
            onClick={onClose}
            aria-label="Close"
            className="flex h-8 w-8 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        {children}
      </div>
    </div>,
    document.body
  )
}
