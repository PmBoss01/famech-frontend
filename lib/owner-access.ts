import type { User } from "@/lib/types"

export const NEW_REQUEST_PATH = "/owner/requests/new"
export const OWNER_VERIFICATION_PATH = "/owner/verification"

// A car owner has to be identity-verified before they can ask for help.
// `null` (the account hasn't loaded yet) is not treated as unverified, so the
// UI never blocks someone just because the check hasn't finished.
export function ownerMustVerify(account: User | null): boolean {
  return account !== null && account.role === "owner" && account.verification_status !== "approved"
}

// Where the "New request" links go: straight to verification when it's still
// needed, so the user never sees the request form first.
export function newRequestHref(account: User | null): string {
  return ownerMustVerify(account) ? OWNER_VERIFICATION_PATH : NEW_REQUEST_PATH
}
