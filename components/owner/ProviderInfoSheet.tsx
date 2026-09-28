"use client"

import { X } from "lucide-react"

import { Stars } from "@/components/ratings/Stars"
import type { NearbyProvider } from "@/lib/types"

const CATEGORY_LABELS: Record<NearbyProvider["service_category"], string> = {
  mechanic: "Mechanic",
  vulcanizer: "Vulcanizer",
  towing: "Towing",
}

export function ProviderInfoSheet({ provider, onClose }: { provider: NearbyProvider; onClose: () => void }) {
  return (
    <div className="absolute inset-x-3 bottom-3 z-[500] rounded-2xl border bg-card p-4 shadow-xl">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wide text-primary">
            {CATEGORY_LABELS[provider.service_category]}
          </p>
          <h3 className="text-base font-bold">{provider.business_name || "Unnamed provider"}</h3>
          {provider.location_landmark && (
            <p className="text-xs text-muted-foreground">{provider.location_landmark}</p>
          )}
        </div>
        <button
          onClick={onClose}
          aria-label="Close"
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
      <div className="mt-3 flex items-center justify-between">
        <Stars
          value={provider.rating_avg !== null ? parseFloat(provider.rating_avg) : null}
          count={provider.rating_count}
        />
        <span className="text-sm font-semibold text-foreground">{provider.distance_km.toFixed(1)} km away</span>
      </div>
    </div>
  )
}
