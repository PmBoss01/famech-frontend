"use client"

import { createContext, useContext, useEffect, useState } from "react"

import { me } from "@/lib/auth"
import type { User } from "@/lib/types"

interface AccountContextValue {
  account: User | null
  setAccount: (user: User) => void
  refreshAccount: () => Promise<void>
}

const AccountContext = createContext<AccountContextValue | null>(null)

// A single shared account fetch for the whole portal — Sidebar, PortalTopBar,
// and the Profile page all read the same object instead of each independently
// calling me(), which was why changing your avatar on the Profile page didn't
// show up in the sidebar/top bar without a full reload.
export function AccountProvider({ children }: { children: React.ReactNode }) {
  const [account, setAccount] = useState<User | null>(null)

  useEffect(() => {
    me().then(setAccount)
  }, [])

  async function refreshAccount() {
    setAccount(await me())
  }

  return (
    <AccountContext.Provider value={{ account, setAccount, refreshAccount }}>{children}</AccountContext.Provider>
  )
}

export function useAccount() {
  const ctx = useContext(AccountContext)
  if (!ctx) throw new Error("useAccount must be used within AccountProvider")
  return ctx
}
