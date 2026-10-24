"use client"

import { useState } from "react"
import { ChevronDown } from "lucide-react"

import { Switch } from "@/components/ui/switch"
import { cn } from "@/lib/utils"
import type { DayHours, Weekday, WorkingHours } from "@/lib/types"

const DAYS: { key: Weekday; label: string }[] = [
  { key: "mon", label: "Monday" },
  { key: "tue", label: "Tuesday" },
  { key: "wed", label: "Wednesday" },
  { key: "thu", label: "Thursday" },
  { key: "fri", label: "Friday" },
  { key: "sat", label: "Saturday" },
  { key: "sun", label: "Sunday" },
]

const DEFAULT_DAY: DayHours = { enabled: true, start: "08:00", end: "18:00" }

export function defaultWorkingHours(): WorkingHours {
  const hours: WorkingHours = {}
  for (const { key } of DAYS) {
    hours[key] = { ...DEFAULT_DAY, enabled: key !== "sun" }
  }
  return hours
}

// Weekly opening hours. When the schedule is on, requests only reach the
// provider inside these hours (Ghana time); off means "whenever I'm available".
export function WorkingHoursEditor({
  value,
  useSchedule,
  onChange,
  onUseScheduleChange,
}: {
  value: WorkingHours
  useSchedule: boolean
  onChange: (value: WorkingHours) => void
  onUseScheduleChange: (on: boolean) => void
}) {
  // Collapsed by default — the on/off switch stays visible either way.
  const [expanded, setExpanded] = useState(false)

  function update(day: Weekday, patch: Partial<DayHours>) {
    onChange({ ...value, [day]: { ...(value[day] ?? DEFAULT_DAY), ...patch } })
  }

  function copyMondayToAll() {
    const monday = value.mon ?? DEFAULT_DAY
    const next: WorkingHours = {}
    for (const { key } of DAYS) next[key] = { ...monday }
    onChange(next)
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-4 rounded-xl border px-4 py-3">
        <div>
          <p className="text-sm font-semibold">Only receive requests during these hours</p>
          <p className="text-xs text-muted-foreground">
            {useSchedule
              ? "Outside your hours you won't be offered new requests."
              : "Off — you're offered requests any time you're available."}
          </p>
        </div>
        <Switch checked={useSchedule} onCheckedChange={onUseScheduleChange} />
      </div>

      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        aria-expanded={expanded}
        className="flex w-full cursor-pointer items-center justify-between rounded-xl border px-4 py-2.5 text-sm font-semibold transition-colors hover:border-primary/40"
      >
        {expanded ? "Hide weekly hours" : "Edit weekly hours"}
        <ChevronDown className={cn("h-4 w-4 text-muted-foreground transition-transform", expanded && "rotate-180")} />
      </button>

      <div className={cn("space-y-2 transition-opacity", !expanded && "hidden", !useSchedule && "pointer-events-none opacity-45")}>
        {DAYS.map(({ key, label }) => {
          const day = value[key] ?? { ...DEFAULT_DAY, enabled: false }
          return (
            <div
              key={key}
              className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl border px-4 py-2.5"
            >
              <label className="flex w-36 items-center gap-3 text-sm font-medium">
                <Switch checked={day.enabled} onCheckedChange={(enabled) => update(key, { enabled })} />
                {label}
              </label>
              {day.enabled ? (
                <div className="flex items-center gap-2 text-sm">
                  <input
                    type="time"
                    value={day.start}
                    onChange={(e) => update(key, { start: e.target.value })}
                    className="h-9 rounded-lg border bg-background px-2.5 text-sm outline-none focus:ring-2 focus:ring-ring/50"
                    aria-label={`${label} opening time`}
                  />
                  <span className="text-muted-foreground">to</span>
                  <input
                    type="time"
                    value={day.end}
                    onChange={(e) => update(key, { end: e.target.value })}
                    className="h-9 rounded-lg border bg-background px-2.5 text-sm outline-none focus:ring-2 focus:ring-ring/50"
                    aria-label={`${label} closing time`}
                  />
                </div>
              ) : (
                <span className="text-xs text-muted-foreground">Closed</span>
              )}
            </div>
          )
        })}
        <button
          type="button"
          onClick={copyMondayToAll}
          className="cursor-pointer text-xs font-semibold text-primary hover:underline"
        >
          Copy Monday&apos;s hours to every day
        </button>
      </div>
    </div>
  )
}
