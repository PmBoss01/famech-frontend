import { AccountProvider } from "@/components/portal/AccountProvider"
import { BottomNav } from "@/components/portal/BottomNav"
import { FloatingChatWidget } from "@/components/portal/FloatingChatWidget"
import { PortalTopBar } from "@/components/portal/PortalTopBar"
import { RoleGuard } from "@/components/portal/RoleGuard"
import { Sidebar } from "@/components/portal/Sidebar"

export default function OwnerLayout({ children }: { children: React.ReactNode }) {
  return (
    <RoleGuard requiredRole="owner">
      <AccountProvider>
        <div className="flex min-h-screen">
          <Sidebar role="owner" className="hidden lg:flex" />
          <div className="min-w-0 flex-1">
            <PortalTopBar />
            <main className="pb-28 lg:pb-0">{children}</main>
          </div>
        </div>
        <BottomNav role="owner" className="lg:hidden" />
        <FloatingChatWidget />
      </AccountProvider>
    </RoleGuard>
  )
}
