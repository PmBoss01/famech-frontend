import { PortalShell } from "@/components/portal/PortalShell"

export default function OwnerLayout({ children }: { children: React.ReactNode }) {
  return <PortalShell role="owner">{children}</PortalShell>
}
