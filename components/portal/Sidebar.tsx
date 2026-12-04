"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { Activity, Briefcase, ChevronsLeft, Star, Wallet, ChevronsRight, Clock, Home, LifeBuoy, LogOut, Plus, ShieldCheck, Tag } from "lucide-react"

import { Logo } from "@/components/brand/Logo"
import { AccountAvatar } from "@/components/portal/AccountAvatar"
import { useAccount } from "@/components/portal/AccountProvider"
import { ConfirmModal } from "@/components/portal/ConfirmModal"
import { RoleBadge } from "@/components/portal/RoleBadge"
import { DiscountModal } from "@/components/portal/DiscountModal"
import { SupportModal } from "@/components/portal/SupportModal"
import { logout } from "@/lib/auth"
import { NEW_REQUEST_PATH, newRequestHref } from "@/lib/owner-access"
import { providerHref } from "@/lib/provider-access"
import { cn } from "@/lib/utils"
import type { Role } from "@/lib/types"

interface NavItem {
  href: string
  label: string
  icon: typeof Home
}

const NAV_ITEMS: Record<Role, NavItem[]> = {
  owner: [
    { href: "/owner/dashboard", label: "Dashboard", icon: Home },
    { href: "/owner/requests/new", label: "New request", icon: Plus },
    { href: "/owner/requests", label: "Active requests", icon: Activity },
    { href: "/owner/verification", label: "Verification", icon: ShieldCheck },
    { href: "/owner/history", label: "History", icon: Clock },
  ],
  mechanic: [
    { href: "/mechanic/dashboard", label: "Dashboard", icon: Home },
    { href: "/mechanic/earnings", label: "Earnings", icon: Wallet },
    { href: "/mechanic/reviews", label: "Reviews", icon: Star },
    { href: "/mechanic/business", label: "Business profile", icon: Briefcase },
    { href: "/mechanic/verification", label: "Verification", icon: ShieldCheck },
    { href: "/mechanic/history", label: "History", icon: Clock },
  ],
}

const COLLAPSE_KEY = "fomec_sidebar_collapsed"

export function Sidebar({ role, className }: { role: Role; className?: string }) {
  const pathname = usePathname()
  const router = useRouter()
  const { account, hasBusinessProfile } = useAccount()
  const [collapsed, setCollapsed] = useState(false)
  const [confirmingLogout, setConfirmingLogout] = useState(false)
  const [supportOpen, setSupportOpen] = useState(false)
  const [discountOpen, setDiscountOpen] = useState(false)

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setCollapsed(localStorage.getItem(COLLAPSE_KEY) === "1")
  }, [])

  function toggleCollapsed() {
    setCollapsed((prev) => {
      const next = !prev
      localStorage.setItem(COLLAPSE_KEY, next ? "1" : "0")
      return next
    })
  }

  function handleLogout() {
    logout()
    router.push("/login")
  }

  return (
    <aside
      className={cn(
        "sticky top-0 flex h-screen flex-col border-r bg-card transition-[width] duration-200",
        collapsed ? "w-[76px]" : "w-64",
        className
      )}
      style={{
        backgroundImage: "linear-gradient(180deg, rgba(5,150,105,0.07) 0%, rgba(16,185,129,0.015) 100%)",
      }}
    >
      <div className={cn("flex items-center justify-between px-4 py-5", collapsed && "flex-col gap-3 px-0")}>
        <Link href="/" className="flex items-center gap-2">
          <Logo size={32} priority />
          {!collapsed && <span className="text-lg font-bold tracking-tight">FOMEC</span>}
        </Link>
        <button
          onClick={toggleCollapsed}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
        >
          {collapsed ? <ChevronsRight className="h-4 w-4" /> : <ChevronsLeft className="h-4 w-4" />}
        </button>
      </div>

      <div className={cn("px-4 pb-4", collapsed && "flex justify-center px-0")}>
        <RoleBadge compact={collapsed} />
      </div>

      <nav className="flex-1 space-y-1 px-3">
        {NAV_ITEMS[role].map((item) => {
          // Most specific match wins, so /owner/requests/new lights up "New
          // request" only, while /owner/requests/<id> lights up "Active requests".
          const best = NAV_ITEMS[role]
            .filter((i) => pathname === i.href || pathname.startsWith(`${i.href}/`))
            .sort((a, b) => b.href.length - a.href.length)[0]
          const active = best?.href === item.href
          return (
            <Link
              key={item.href}
              // An unverified owner goes straight to verification, never to a
              // request form they can't use.
              href={item.href === NEW_REQUEST_PATH ? newRequestHref(account) : providerHref(item.href, role, hasBusinessProfile)}
              title={collapsed ? item.label : undefined}
              className={cn(
                "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors",
                collapsed && "justify-center px-0",
                active
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
              )}
            >
              <item.icon className="h-[18px] w-[18px] shrink-0" />
              {!collapsed && item.label}
            </Link>
          )
        })}
      </nav>

      <div className="space-y-1 px-3">
        {role === "owner" && (
          <button
            onClick={() => setDiscountOpen(true)}
            title={collapsed ? "Discount" : undefined}
            className={cn(
              "flex w-full cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground",
              collapsed && "justify-center px-0"
            )}
          >
            <Tag className="h-[18px] w-[18px] shrink-0" />
            {!collapsed && "Discount"}
          </button>
        )}
        <button
          onClick={() => setSupportOpen(true)}
          title={collapsed ? "Support" : undefined}
          className={cn(
            "flex w-full cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground",
            collapsed && "justify-center px-0"
          )}
        >
          <LifeBuoy className="h-[18px] w-[18px] shrink-0" />
          {!collapsed && "Support"}
        </button>
      </div>

      <div className="space-y-1 border-t px-3 py-3">
        <button
          onClick={() => setConfirmingLogout(true)}
          title={collapsed ? "Log out" : undefined}
          className={cn(
            "flex w-full cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-destructive transition-colors hover:bg-destructive/15 hover:text-destructive",
            collapsed && "justify-center px-0"
          )}
        >
          <LogOut className="h-[18px] w-[18px] shrink-0" />
          {!collapsed && "Log out"}
        </button>

        <Link
          href={role === "owner" ? "/owner/profile" : "/mechanic/profile"}
          title={collapsed ? "Profile & settings" : undefined}
          className={cn(
            "flex items-center gap-2.5 rounded-xl px-2 py-2 transition-colors hover:bg-accent",
            collapsed && "justify-center px-0"
          )}
        >
          <AccountAvatar account={account} size={32} />
          {!collapsed && (
            <span className="min-w-0">
              <span className="block truncate text-sm font-semibold">{account?.username ?? " "}</span>
              <span className="block text-xs text-muted-foreground">Profile &amp; settings</span>
            </span>
          )}
        </Link>
      </div>

      <ConfirmModal
        open={confirmingLogout}
        onClose={() => setConfirmingLogout(false)}
        onConfirm={handleLogout}
        title="Log out?"
        body="You'll need to sign in again to access your account."
        confirmLabel="Log out"
      />
      <SupportModal open={supportOpen} onClose={() => setSupportOpen(false)} />
      {role === "owner" && <DiscountModal open={discountOpen} onClose={() => setDiscountOpen(false)} />}
    </aside>
  )
}
