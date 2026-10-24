import { Fragment } from "react"

import { AccountProvider } from "@/components/portal/AccountProvider"
import { JobsProvider } from "@/components/portal/JobsProvider"
import { BottomNav } from "@/components/portal/BottomNav"
import { FloatingChatWidget } from "@/components/portal/FloatingChatWidget"
import { PortalTopBar } from "@/components/portal/PortalTopBar"
import { RoleGuard } from "@/components/portal/RoleGuard"
import { Sidebar } from "@/components/portal/Sidebar"
import type { Role } from "@/lib/types"

// Shared frame for every signed-in page — car owners and all provider types
// get the same sidebar/top bar/bottom nav; what differs is the nav items and
// which badge the role label shows (see Sidebar/RoleBadge).
export function PortalShell({ role, children }: { role: Role; children: React.ReactNode }) {
  const Live = role === "mechanic" ? JobsProvider : Fragment
  return (
    <RoleGuard requiredRole={role}>
      <AccountProvider>
        <Live>
        <div className="flex min-h-screen">
          <Sidebar role={role} className="hidden lg:flex" />
          <div className="min-w-0 flex-1">
            <PortalTopBar />
            <main className="pb-28 lg:pb-0">{children}</main>
          </div>
        </div>
        <BottomNav role={role} className="lg:hidden" />
        <FloatingChatWidget />
        </Live>
      </AccountProvider>
    </RoleGuard>
  )
}
