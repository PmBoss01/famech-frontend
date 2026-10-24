"use client"

import { Car } from "lucide-react"

import { ServiceCategoryIcon } from "@/components/icons/ServiceCategoryIcon"
import { useAccount } from "@/components/portal/AccountProvider"
import { PROVIDER_LABELS } from "@/lib/provider"
import { cn } from "@/lib/utils"

// The one place that says which kind of account you're in — owners and every
// provider type share the same portal layout, so this is what tells them apart.
export function RoleBadge({ className, compact = false }: { className?: string; compact?: boolean }) {
  const { account, providerCategory } = useAccount()
  if (!account) return null

  const isOwner = account.role === "owner"
  const label = isOwner ? "Car owner" : providerCategory ? PROVIDER_LABELS[providerCategory] : "Provider"

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full bg-accent px-2.5 py-1 text-[11px] font-semibold text-accent-foreground",
        className
      )}
    >
      {isOwner ? (
        <Car className="h-3.5 w-3.5" />
      ) : (
        <ServiceCategoryIcon category={providerCategory ?? "mechanic"} className="h-3.5 w-3.5" />
      )}
      {!compact && label}
      {compact && <span className="sr-only">{label}</span>}
    </span>
  )
}

export function useRoleLabel() {
  const { account, providerCategory } = useAccount()
  if (!account) return null
  if (account.role === "owner") return "Car owner"
  return providerCategory ? PROVIDER_LABELS[providerCategory] : "Provider"
}
