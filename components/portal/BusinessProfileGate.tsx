"use client"

import { useEffect } from "react"
import { usePathname, useRouter } from "next/navigation"
import { Loader2 } from "lucide-react"

import { useAccount } from "@/components/portal/AccountProvider"
import { PROVIDER_OPEN_PATHS, PROVIDER_SETUP_PATH } from "@/lib/provider-access"

// Setting up the business profile is mandatory — without it there's no
// location or service area to match requests to — so everything else in the
// provider portal sends them to the setup page until it exists.
//
// The page behind the gate is never rendered until the profile is known to
// exist, so a provider who still has to set up never sees another page flash
// up before being sent to setup. (The sidebar and bottom nav already point
// straight at the setup page in that case; this covers typed or saved URLs.)
export function BusinessProfileGate({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const router = useRouter()
  const { hasBusinessProfile } = useAccount()
  const open = PROVIDER_OPEN_PATHS.includes(pathname)
  const mustSetUp = !open && hasBusinessProfile === false

  useEffect(() => {
    if (mustSetUp) router.replace(PROVIDER_SETUP_PATH)
  }, [mustSetUp, router])

  if (!open && hasBusinessProfile !== true) {
    return (
      <div className="flex justify-center py-24" role="status" aria-label="Checking your business profile">
        <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
      </div>
    )
  }

  return <>{children}</>
}
