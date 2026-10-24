"use client"

import { useEffect } from "react"
import { usePathname, useRouter } from "next/navigation"
import { isAxiosError } from "axios"

import { getMyProfile } from "@/lib/mechanics"

// Pages a provider can open before their business profile exists: the
// dashboard (shows the setup prompt), the setup page itself, and their
// account settings (so they can still log out or change their password).
const OPEN_PATHS = ["/mechanic/dashboard", "/mechanic/business", "/mechanic/profile"]

// Setting up the business profile is mandatory — without it there's no
// location or service area to match requests to — so everything else in the
// provider portal sends them to the setup page until it exists.
export function BusinessProfileGate({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const router = useRouter()

  useEffect(() => {
    if (OPEN_PATHS.includes(pathname)) return
    getMyProfile().catch((err) => {
      if (isAxiosError(err) && err.response?.status === 404) router.replace("/mechanic/business")
    })
  }, [pathname, router])

  return <>{children}</>
}
