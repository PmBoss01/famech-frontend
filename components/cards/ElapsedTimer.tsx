"use client"

import { useEffect, useState } from "react"
import { Timer } from "lucide-react"

import { cn } from "@/lib/utils"

// Minutes and seconds only — the threshold is minutes, so there's no hours part.
function format(totalSeconds: number) {
  const m = Math.floor(totalSeconds / 60)
  const s = totalSeconds % 60
  return `${m}:${String(s).padStart(2, "0")}`
}

// A timer that counts UP from when something started — how long a request has
// been waiting — rather than a countdown, so nobody feels rushed to decide.
// With `until`, it counts towards that threshold ("1:50 / 10:00") and stops
// there instead of running on.
export function ElapsedTimer({
  since,
  until,
  label = "waiting",
  className,
}: {
  since: string
  until?: string | null
  label?: string
  className?: string
}) {
  const start = new Date(since).getTime()
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [])

  const total = until ? Math.max(1, Math.floor((new Date(until).getTime() - start) / 1000)) : null
  const elapsed = Math.max(0, Math.floor((now - start) / 1000))
  const seconds = total === null ? elapsed : Math.min(elapsed, total)
  const nearLimit = total !== null && seconds / total >= 0.8

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold tabular-nums",
        nearLimit ? "bg-amber-500/15 text-amber-700 dark:text-amber-400" : "bg-secondary text-secondary-foreground",
        className
      )}
    >
      <Timer className="h-3 w-3" />
      {format(seconds)}
      {total !== null && <span className="font-normal opacity-70">/ {format(total)}</span>} {label}
    </span>
  )
}
