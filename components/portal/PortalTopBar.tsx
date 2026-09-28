"use client"

import { useRef, useState } from "react"
import Link from "next/link"
import { Bell } from "lucide-react"

import { AccountAvatar } from "@/components/portal/AccountAvatar"
import { useAccount } from "@/components/portal/AccountProvider"
import { ThemeToggle } from "@/components/theme-toggle"

const DATE_FORMATTER = new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long" })

// Persistent across every page in the portal (lives in the layout, not a
// single page) — a compact top bar rather than the old page-level greeting
// block, with the notification/theme controls the user asked to always see.
export function PortalTopBar() {
  const { account } = useAccount()
  const [notifOpen, setNotifOpen] = useState(false)
  const notifRef = useRef<HTMLDivElement>(null)

  const lastLogin = account?.last_login ? new Date(account.last_login) : null

  return (
    <header
      className="sticky top-0 z-20 flex h-14 items-center justify-between border-b px-4 backdrop-blur-sm sm:px-6"
      style={{ background: "linear-gradient(135deg, rgba(5,150,105,0.08) 0%, rgba(16,185,129,0.03) 100%)" }}
    >
      <div className="min-w-0">
        <p className="truncate text-sm font-semibold">Welcome, {account?.username ?? " "}</p>
        {lastLogin && (
          <p className="truncate text-[11px] text-muted-foreground">Last login {DATE_FORMATTER.format(lastLogin)}</p>
        )}
      </div>

      <div className="flex items-center gap-1.5">
        <div ref={notifRef} className="relative">
          <button
            onClick={() => setNotifOpen((v) => !v)}
            aria-label="Notifications"
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-foreground/70 transition-colors hover:bg-accent hover:text-accent-foreground"
          >
            <Bell className="h-4 w-4" />
          </button>
          {notifOpen && (
            <div className="absolute right-0 top-10 w-64 rounded-xl border bg-card p-4 text-center shadow-lg">
              <p className="text-xs text-muted-foreground">No notifications yet.</p>
            </div>
          )}
        </div>

        <ThemeToggle className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-foreground/70 transition-colors hover:bg-accent hover:text-accent-foreground" />

        <Link href="/owner/profile" className="ml-1">
          <AccountAvatar account={account} size={32} />
        </Link>
      </div>
    </header>
  )
}
