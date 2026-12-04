"use client"

import { createContext, useContext, useEffect, useState } from "react"
import { isAxiosError } from "axios"

import { me } from "@/lib/auth"
import { getMyProfile } from "@/lib/mechanics"
import { getStoredProviderType, setStoredProviderType } from "@/lib/provider"
import type { ServiceCategory, User } from "@/lib/types"

interface AccountContextValue {
  account: User | null
  setAccount: (user: User) => void
  refreshAccount: () => Promise<void>
  // Which kind of provider this account is — null for car owners (and until
  // loaded). Comes from the business profile once it exists, otherwise from
  // what they picked at registration.
  providerCategory: ServiceCategory | null
  // Changes which kind of provider the whole portal shows (badge, dashboard).
  // Used while a provider is choosing theirs on the business-profile setup page.
  setProviderCategory: (category: ServiceCategory) => void
  // Providers only: whether their business profile exists. null until known
  // (and always null for car owners). Used to send providers to setup first.
  hasBusinessProfile: boolean | null
  setHasBusinessProfile: (value: boolean) => void
}

const AccountContext = createContext<AccountContextValue | null>(null)

// A single shared account fetch for the whole portal — Sidebar, PortalTopBar,
// and the Profile page all read the same object instead of each independently
// calling me(), which was why changing your avatar on the Profile page didn't
// show up in the sidebar/top bar without a full reload.
export function AccountProvider({ children }: { children: React.ReactNode }) {
  const [account, setAccount] = useState<User | null>(null)
  const [providerCategory, setProviderCategory] = useState<ServiceCategory | null>(null)
  const [hasBusinessProfile, setHasBusinessProfile] = useState<boolean | null>(null)

  useEffect(() => {
    me().then((user) => {
      setAccount(user)
      if (user.role !== "mechanic") return
      setProviderCategory(getStoredProviderType() ?? "mechanic")
      getMyProfile()
        .then((profile) => {
          setProviderCategory(profile.service_category)
          setStoredProviderType(profile.service_category)
          setHasBusinessProfile(true)
        })
        .catch((err) => {
          // 404: no business profile yet — keep the registration-time category
          // fallback and send them to setup. Any other failure (a network blip)
          // must not lock them out, so only a clear 404 means "no profile".
          setHasBusinessProfile(!(isAxiosError(err) && err.response?.status === 404))
        })
    })
  }, [])

  // The choice is also remembered, so a reload before the profile is saved
  // keeps showing what they picked.
  function chooseProviderCategory(category: ServiceCategory) {
    setProviderCategory(category)
    setStoredProviderType(category)
  }

  async function refreshAccount() {
    setAccount(await me())
  }

  return (
    <AccountContext.Provider value={{
        account,
        setAccount,
        refreshAccount,
        providerCategory,
        setProviderCategory: chooseProviderCategory,
        hasBusinessProfile,
        setHasBusinessProfile,
      }}>
      {children}
    </AccountContext.Provider>
  )
}

export function useAccount() {
  const ctx = useContext(AccountContext)
  if (!ctx) throw new Error("useAccount must be used within AccountProvider")
  return ctx
}
