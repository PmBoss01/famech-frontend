"use client"

import { Disc, Truck, Wrench } from "lucide-react"

import { cn } from "@/lib/utils"
import type { ServiceCategory } from "@/lib/types"

const OPTIONS: { value: ServiceCategory; label: string; icon: typeof Wrench }[] = [
  { value: "mechanic", label: "Mechanic", icon: Wrench },
  { value: "vulcanizer", label: "Vulcanizer", icon: Disc },
  { value: "towing", label: "Towing", icon: Truck },
]

export function ServiceTypeSelector({
  value,
  onChange,
}: {
  value: ServiceCategory
  onChange: (value: ServiceCategory) => void
}) {
  return (
    <div className="grid w-fit grid-cols-3 gap-1 rounded-xl bg-secondary p-1">
      {OPTIONS.map((option) => {
        const active = option.value === value
        return (
          <button
            key={option.value}
            type="button"
            onClick={() => onChange(option.value)}
            className={cn(
              "flex cursor-pointer items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors",
              active ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
            )}
          >
            <option.icon className="h-3.5 w-3.5" />
            {option.label}
          </button>
        )
      })}
    </div>
  )
}
