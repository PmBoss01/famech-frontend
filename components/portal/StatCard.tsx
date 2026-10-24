"use client"

import type { LucideIcon } from "lucide-react"

// Each stat gets its own colour; the gradient + corner "spots" are built from
// that one RGB triplet so they read in both light and dark themes.
export type StatTone = "emerald" | "blue" | "teal" | "amber"
const STAT_TONES: Record<StatTone, { rgb: string; text: string }> = {
  emerald: { rgb: "5,150,105", text: "text-emerald-600 dark:text-emerald-400" },
  blue: { rgb: "37,99,235", text: "text-blue-600 dark:text-blue-400" },
  teal: { rgb: "13,148,136", text: "text-teal-600 dark:text-teal-400" },
  amber: { rgb: "217,119,6", text: "text-amber-600 dark:text-amber-400" },
}

export function StatCard({
  icon: Icon,
  label,
  value,
  hint,
  tone,
}: {
  icon: LucideIcon
  label: string
  value: string
  hint?: string
  tone: StatTone
}) {
  const { rgb, text } = STAT_TONES[tone]
  return (
    <div
      className="group relative overflow-hidden rounded-2xl border p-4 transition-all duration-200 hover:-translate-y-1 hover:shadow-lg"
      style={{
        background: `linear-gradient(135deg, rgba(${rgb},0.16) 0%, rgba(${rgb},0.05) 55%, transparent 100%)`,
        borderColor: `rgba(${rgb},0.22)`,
      }}
    >
      {/* Corner spots, top-right */}
      <span
        aria-hidden
        className="pointer-events-none absolute -right-7 -top-7 h-24 w-24 rounded-full transition-transform duration-300 group-hover:scale-125"
        style={{ background: `radial-gradient(circle, rgba(${rgb},0.38) 0%, rgba(${rgb},0) 70%)` }}
      />
      <span
        aria-hidden
        className="pointer-events-none absolute right-9 top-3 h-2 w-2 rounded-full"
        style={{ background: `rgba(${rgb},0.45)` }}
      />
      <span
        aria-hidden
        className="pointer-events-none absolute right-4 top-12 h-1.5 w-1.5 rounded-full"
        style={{ background: `rgba(${rgb},0.3)` }}
      />
      <Icon aria-hidden className={`pointer-events-none absolute right-3 top-3 h-6 w-6 opacity-80 ${text}`} />

      <p className="text-xs font-semibold text-muted-foreground">{label}</p>
      <p className="mt-3 text-3xl font-bold tracking-tight">{value}</p>
      {hint && <p className={`mt-0.5 text-[11px] font-medium ${text}`}>{hint}</p>}
    </div>
  )
}
