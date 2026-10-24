"use client"

import { createContext, useContext, useEffect, useState } from "react"

import { me } from "@/lib/auth"
import { getMyProfile } from "@/lib/mechanics"
import { getStoredProviderType } from "@/lib/provider"
import type { ServiceCategory, User } from "@/lib/types"

interface AccountContextValue {
  account: User | null
  setAccount: (user: User) => void
  refreshAccount: () => Promise<void>
  // Which kind of provider this account is — null for car owners (and until
  // loaded). Comes from the business profile once it exists, otherwise from
  // what they picked at registration.
  providerCategory: ServiceCategory | null
}

const AccountContext = createContext<AccountContextValue | null>(null)

// A single shared account fetch for the whole portal — Sidebar, PortalTopBar,
// and the Profile page all read the same object instead of each independently
// calling me(), which was why changing your avatar on the Profile page didn't
// show up in the sidebar/top bar without a full reload.
export function AccountProvider({ children }: { children: React.ReactNode }) {
  const [account, setAccount] = useState<User | null>(null)
  const [providerCategory, setProviderCategory] = useState<ServiceCategory | null>(null)

  useEffect(() => {
    me().then((user) => {
      setAccount(user)
      if (user.role !== "mechanic") return
      setProviderCategory(getStoredProviderType() ?? "mechanic")
      getMyProfile()
        .then((profile) => setProviderCategory(profile.service_category))
        .catch(() => {
          // No business profile yet — keep the registration-time fallback.
        })
    })
  }, [])

  async function refreshAccount() {
    setAccount(await me())
  }

  return (
    <AccountContext.Provider value={{ account, setAccount, refreshAccount, providerCategory }}>
      {children}
    </AccountContext.Provider>
  )
}

export function useAccount() {
  const ctx = useContext(AccountContext)
  if (!ctx) throw new Error("useAccount must be used within AccountProvider")
  return ctx
}
