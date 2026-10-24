import { BusinessProfileGate } from "@/components/portal/BusinessProfileGate"
import { PortalShell } from "@/components/portal/PortalShell"

export default function MechanicLayout({ children }: { children: React.ReactNode }) {
  return (
    <PortalShell role="mechanic">
      <BusinessProfileGate>{children}</BusinessProfileGate>
    </PortalShell>
  )
}
