"use client"

import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { Bell, Check, Copy, Megaphone, Wrench } from "lucide-react"

import { AccountAvatar } from "@/components/portal/AccountAvatar"
import { useAccount } from "@/components/portal/AccountProvider"
import { useOptionalJobs } from "@/components/portal/JobsProvider"
import { RoleBadge } from "@/components/portal/RoleBadge"
import { ThemeToggle } from "@/components/theme-toggle"
import { useToast } from "@/components/ui/toast"
import { listNotifications, markNotificationsRead, type AdminNotification } from "@/lib/notifications"

const DATE_FORMATTER = new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long" })

// Persistent across every page in the portal (lives in the layout, not a
// single page) — a compact top bar rather than the old page-level greeting
// block, with the notification/theme controls the user asked to always see.
export function PortalTopBar() {
  const { account } = useAccount()
  const [notifOpen, setNotifOpen] = useState(false)
  const notifRef = useRef<HTMLDivElement>(null)
  const jobs = useOptionalJobs()
  const [announcements, setAnnouncements] = useState<AdminNotification[]>([])
  const [copied, setCopied] = useState<string | null>(null)
  const toast = useToast()

  // Messages the FOMEC team sends from the admin (to everyone, a role, or one
  // person) — refreshed every 30s alongside the live request notifications.
  useEffect(() => {
    const load = () => listNotifications().then(setAnnouncements).catch(() => {})
    load()
    const interval = setInterval(() => {
      if (document.visibilityState === "visible") load()
    }, 30_000)
    return () => clearInterval(interval)
  }, [])

  // One list: requests waiting on you (providers) + announcements, newest first.
  const notifications = [
    ...(jobs?.notifications ?? []).map((n) => ({ ...n, kind: "request" as const })),
    ...announcements.map((n) => ({
      id: `a-${n.id}`,
      title: n.title,
      body: n.body,
      href: n.link || null,
      code: n.code,
      at: new Date(n.created_at).getTime(),
      read: n.is_read,
      kind: "announcement" as const,
    })),
  ].sort((a, b) => b.at - a.at)
  const unread = notifications.filter((n) => !n.read).length

  async function copyCode(code: string) {
    try {
      await navigator.clipboard.writeText(code)
      setCopied(code)
      toast.success("Code copied", `${code} — open Discounts in the sidebar to redeem it.`)
      setTimeout(() => setCopied((c) => (c === code ? null : c)), 2000)
    } catch {
      toast.error("Couldn't copy the code", `Select it and copy it by hand: ${code}`)
    }
  }

  function handleBellClick() {
    const opening = !notifOpen
    setNotifOpen(opening)
    if (!opening) return
    jobs?.markAllRead()
    if (announcements.some((n) => !n.is_read)) {
      markNotificationsRead()
        .then(() => setAnnouncements((prev) => prev.map((n) => ({ ...n, is_read: true }))))
        .catch(() => {})
    }
  }

  // Close the dropdown when clicking anywhere outside it.
  useEffect(() => {
    if (!notifOpen) return
    const onDown = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) setNotifOpen(false)
    }
    document.addEventListener("mousedown", onDown)
    return () => document.removeEventListener("mousedown", onDown)
  }, [notifOpen])

  const lastLogin = account?.last_login ? new Date(account.last_login) : null

  return (
    <header
      className="sticky top-0 z-20 flex h-14 items-center justify-between border-b px-4 backdrop-blur-sm sm:px-6"
      style={{ background: "linear-gradient(135deg, rgba(5,150,105,0.08) 0%, rgba(16,185,129,0.03) 100%)" }}
    >
      <div className="flex min-w-0 items-center gap-3">
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold">Welcome, {account?.username ?? " "}</p>
          {lastLogin && (
            <p className="truncate text-[11px] text-muted-foreground">Last login {DATE_FORMATTER.format(lastLogin)}</p>
          )}
        </div>
        <RoleBadge className="hidden sm:inline-flex" />
      </div>

      <div className="flex items-center gap-1.5">
        <div ref={notifRef} className="relative">
          <button
            onClick={handleBellClick}
            aria-label="Notifications"
            className="relative flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-foreground/70 transition-colors hover:bg-accent hover:text-accent-foreground"
          >
            <Bell className="h-4 w-4" />
            {unread > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-bold text-white">
                {unread}
              </span>
            )}
          </button>
          {notifOpen && (
            <div className="absolute right-0 top-10 w-80 overflow-hidden rounded-xl border bg-card shadow-lg">
              {notifications.length === 0 ? (
                <p className="p-4 text-center text-xs text-muted-foreground">No notifications yet.</p>
              ) : (
                <ul className="max-h-80 divide-y overflow-y-auto">
                  {notifications.map((n) => {
                    const Icon = n.kind === "request" ? Wrench : Megaphone
                    const content = (
                      <div className="flex gap-3">
                        <span
                          className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${n.kind === "request" ? "bg-primary/15 text-primary" : "bg-accent text-accent-foreground"}`}
                        >
                          <Icon className="h-3.5 w-3.5" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="flex items-center gap-1.5 text-xs font-semibold">
                            {n.title}
                            {!n.read && <span className="h-1.5 w-1.5 rounded-full bg-primary" />}
                          </p>
                          {n.body && <p className="line-clamp-2 text-xs text-muted-foreground">{n.body}</p>}
                          <p className="mt-0.5 text-[10px] text-muted-foreground/80">
                            {new Date(n.at).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}
                          </p>
                        </div>
                      </div>
                    )
                    const code = "code" in n ? (n.code as string) : ""
                    return (
                      <li key={n.id}>
                        {code && (
                          <div className="px-4 pt-3">
                            <div className="px-0">{content}</div>
                            <button
                              type="button"
                              onClick={() => copyCode(code)}
                              className="mb-3 ml-10 mt-2 inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-dashed border-primary/50 bg-accent/40 px-3 py-1.5 font-mono text-xs font-bold tracking-wide text-primary transition-colors hover:bg-accent"
                            >
                              {copied === code ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                              {code}
                              <span className="font-sans font-semibold">{copied === code ? "Copied" : "Copy"}</span>
                            </button>
                          </div>
                        )}
                        {!code && (n.href ? (
                          <Link
                            href={n.href}
                            onClick={() => setNotifOpen(false)}
                            className="block px-4 py-3 transition-colors hover:bg-accent/50"
                          >
                            {content}
                          </Link>
                        ) : (
                          <div className="px-4 py-3">{content}</div>
                        ))}
                      </li>
                    )
                  })}
                </ul>
              )}
              {jobs && jobs.browserAlerts === "default" && (
                <button
                  onClick={() => jobs.enableBrowserAlerts()}
                  className="w-full cursor-pointer border-t px-4 py-2.5 text-xs font-semibold text-primary hover:bg-accent/50"
                >
                  Turn on desktop alerts
                </button>
              )}
            </div>
          )}
        </div>

        <ThemeToggle className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-foreground/70 transition-colors hover:bg-accent hover:text-accent-foreground" />

        <Link href={account?.role === "mechanic" ? "/mechanic/profile" : "/owner/profile"} className="ml-1">
          <AccountAvatar account={account} size={32} />
        </Link>
      </div>
    </header>
  )
}
