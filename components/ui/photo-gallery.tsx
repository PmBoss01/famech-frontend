"use client"

import { useCallback, useEffect, useState } from "react"
import { createPortal } from "react-dom"
import { ChevronLeft, ChevronRight, Images, Maximize2, X } from "lucide-react"

import { cn } from "@/lib/utils"

function Lightbox({
  urls,
  index,
  onIndex,
  onClose,
}: {
  urls: string[]
  index: number
  onIndex: (i: number) => void
  onClose: () => void
}) {
  const go = useCallback((delta: number) => onIndex((index + delta + urls.length) % urls.length), [index, urls.length, onIndex])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose()
      if (e.key === "ArrowRight") go(1)
      if (e.key === "ArrowLeft") go(-1)
    }
    window.addEventListener("keydown", onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = "hidden"
    return () => {
      window.removeEventListener("keydown", onKey)
      document.body.style.overflow = prev
    }
  }, [go, onClose])

  return createPortal(
    <div className="fixed inset-0 z-[1100] flex flex-col bg-black/90" role="dialog" aria-label="Photo viewer">
      <div className="flex items-center justify-between px-5 py-4 text-white">
        <span className="text-sm font-semibold tabular-nums">
          {index + 1} / {urls.length}
        </span>
        <button onClick={onClose} aria-label="Close" className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full hover:bg-white/15">
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="relative flex min-h-0 flex-1 items-center justify-center px-4" onClick={onClose}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={urls[index]}
          alt={`Photo ${index + 1}`}
          className="max-h-full max-w-full rounded-lg object-contain"
          onClick={(e) => e.stopPropagation()}
        />
        {urls.length > 1 && (
          <>
            <button
              aria-label="Previous photo"
              onClick={(e) => {
                e.stopPropagation()
                go(-1)
              }}
              className="absolute left-4 flex h-11 w-11 cursor-pointer items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25"
            >
              <ChevronLeft className="h-6 w-6" />
            </button>
            <button
              aria-label="Next photo"
              onClick={(e) => {
                e.stopPropagation()
                go(1)
              }}
              className="absolute right-4 flex h-11 w-11 cursor-pointer items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25"
            >
              <ChevronRight className="h-6 w-6" />
            </button>
          </>
        )}
      </div>

      {urls.length > 1 && (
        <div className="flex justify-center gap-2 overflow-x-auto px-4 py-4">
          {urls.map((url, i) => (
            <button
              key={url}
              onClick={() => onIndex(i)}
              className={cn(
                "h-14 w-14 shrink-0 cursor-pointer overflow-hidden rounded-lg border-2 transition-opacity",
                i === index ? "border-white" : "border-transparent opacity-60 hover:opacity-100"
              )}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={url} alt="" className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>,
    document.body
  )
}

// A main photo with previous/next arrows and a thumbnail strip underneath;
// click the photo to open it full-screen (arrow keys / Esc work there).
export function PhotoGallery({ urls, className }: { urls: string[]; className?: string }) {
  const [index, setIndex] = useState(0)
  const [open, setOpen] = useState(false)
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMounted(true)
  }, [])

  if (urls.length === 0) return null
  const current = Math.min(index, urls.length - 1)

  return (
    <div className={className}>
      <div className="group relative overflow-hidden rounded-xl border bg-secondary">
        <button type="button" onClick={() => setOpen(true)} className="block w-full cursor-zoom-in" aria-label="Open photo full screen">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={urls[current]} alt={`Photo ${current + 1} of ${urls.length}`} className="h-72 w-full object-cover sm:h-80" />
        </button>

        <span className="pointer-events-none absolute left-3 top-3 flex items-center gap-1.5 rounded-full bg-black/55 px-2.5 py-1 text-[11px] font-semibold text-white">
          <Images className="h-3 w-3" />
          {current + 1} / {urls.length}
        </span>
        <span className="pointer-events-none absolute right-3 top-3 flex h-7 w-7 items-center justify-center rounded-full bg-black/55 text-white opacity-0 transition-opacity group-hover:opacity-100">
          <Maximize2 className="h-3.5 w-3.5" />
        </span>

        {urls.length > 1 && (
          <>
            <button
              type="button"
              aria-label="Previous photo"
              onClick={() => setIndex((current - 1 + urls.length) % urls.length)}
              className="absolute left-3 top-1/2 flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-black/50 text-white opacity-0 transition-opacity hover:bg-black/70 group-hover:opacity-100"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              aria-label="Next photo"
              onClick={() => setIndex((current + 1) % urls.length)}
              className="absolute right-3 top-1/2 flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-black/50 text-white opacity-0 transition-opacity hover:bg-black/70 group-hover:opacity-100"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </>
        )}
      </div>

      {urls.length > 1 && (
        <div className="mt-2.5 flex gap-2 overflow-x-auto pb-1">
          {urls.map((url, i) => (
            <button
              key={url}
              type="button"
              onClick={() => setIndex(i)}
              aria-label={`Show photo ${i + 1}`}
              className={cn(
                "h-16 w-16 shrink-0 cursor-pointer overflow-hidden rounded-lg border-2 transition-all",
                i === current ? "border-primary" : "border-transparent opacity-65 hover:opacity-100"
              )}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={url} alt="" className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      )}

      {mounted && open && <Lightbox urls={urls} index={current} onIndex={setIndex} onClose={() => setOpen(false)} />}
    </div>
  )
}
