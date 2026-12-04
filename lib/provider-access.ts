import type { Role } from "@/lib/types"

export const PROVIDER_SETUP_PATH = "/mechanic/business"

// Pages a provider can open before their business profile exists: the
// dashboard (shows the setup prompt), the setup page itself, and their
// account settings (so they can still log out or change their password).
export const PROVIDER_OPEN_PATHS = ["/mechanic/dashboard", PROVIDER_SETUP_PATH, "/mechanic/profile"]

// `hasProfile` is null while it is still being checked. Only a confirmed "no
// profile yet" (false) sends a provider to setup.
export function providerHref(href: string, role: Role, hasProfile: boolean | null): string {
  if (role !== "mechanic" || hasProfile !== false) return href
  return PROVIDER_OPEN_PATHS.includes(href) ? href : PROVIDER_SETUP_PATH
}
