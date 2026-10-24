"use client"

import { useState } from "react"
import { Star } from "lucide-react"

import { cn } from "@/lib/utils"

// Stars fill by the exact value (1.67 shows one full star and two-thirds of the
// next), not rounded — so a provider still climbing from FOMEC's verification
// star doesn't look like a finished 5-star one.
export function Stars({
  value,
  count,
  size = "sm",
}: {
  value: number | null
  count?: number
  size?: "sm" | "md"
}) {
  const starSize = size === "sm" ? "h-3.5 w-3.5" : "h-5 w-5"

  return (
    <span className="inline-flex items-center gap-1">
      <span className="flex" aria-label={value !== null ? `${value.toFixed(1)} out of 5 stars` : "No rating"}>
        {[1, 2, 3, 4, 5].map((n) => {
          const fill = value === null ? 0 : Math.max(0, Math.min(1, value - (n - 1)))
          return (
            <span key={n} className={cn("relative inline-block", starSize)}>
              <Star className={cn("absolute inset-0", starSize, "text-border")} />
              {fill > 0 && (
                <span className="absolute inset-0 overflow-hidden" style={{ width: `${fill * 100}%` }}>
                  <Star className={cn(starSize, "fill-primary text-primary")} />
                </span>
              )}
            </span>
          )
        })}
      </span>
      {value !== null ? (
        <span className="text-xs font-semibold text-muted-foreground">
          {value.toFixed(1)}
          {count !== undefined && <span className="font-normal"> ({count})</span>}
        </span>
      ) : (
        <span className="text-xs text-muted-foreground">No ratings yet</span>
      )}
    </span>
  )
}

export function StarInput({ value, onChange }: { value: number; onChange: (value: number) => void }) {
  const [hover, setHover] = useState<number | null>(null)
  const shown = hover ?? value

  return (
    <div className="flex gap-1">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          onClick={() => onChange(n)}
          onMouseEnter={() => setHover(n)}
          onMouseLeave={() => setHover(null)}
          aria-label={`${n} star${n === 1 ? "" : "s"}`}
          className="p-0.5"
        >
          <Star className={cn("h-7 w-7", n <= shown ? "fill-primary text-primary" : "text-border")} />
        </button>
      ))}
    </div>
  )
}
