import type { ServiceCategory } from "@/lib/types"

export const PROVIDER_LABELS: Record<ServiceCategory, string> = {
  mechanic: "Mechanic",
  vulcanizer: "Vulcanizer",
  towing: "Towing",
}

const STORAGE_KEY = "fomec_provider_type"

// Registration is where someone picks mechanic / vulcanizer / towing, but the
// API only knows the single "mechanic" role — so the pick is remembered here
// until their business profile exists and carries the category itself.
export function getStoredProviderType(): ServiceCategory | null {
  if (typeof window === "undefined") return null
  const value = localStorage.getItem(STORAGE_KEY)
  return value === "mechanic" || value === "vulcanizer" || value === "towing" ? value : null
}

export function setStoredProviderType(type: ServiceCategory) {
  localStorage.setItem(STORAGE_KEY, type)
}

export function clearStoredProviderType() {
  localStorage.removeItem(STORAGE_KEY)
}
