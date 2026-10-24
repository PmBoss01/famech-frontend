"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { isAxiosError } from "axios"
import {
  Banknote,
  Calendar,
  CalendarDays,
  CheckCircle2,
  Clock,
  CreditCard,
  Loader2,
  Percent,
  Receipt,
  TrendingUp,
  TriangleAlert,
  Wallet,
} from "lucide-react"

import { StatCard } from "@/components/portal/StatCard"
import { Button } from "@/components/ui/button"
import { getEarnings, settleBalance, verifyBalance } from "@/lib/jobs"
import { getMyProfile } from "@/lib/mechanics"
import { cn } from "@/lib/utils"
import type { Earnings } from "@/lib/types"

const money = (value: string | number) =>
  `GHS ${Number(value).toLocaleString("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
const DAY_LABEL = new Intl.DateTimeFormat("en-GB", { weekday: "short" })
const DATE_LABEL = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short" })

function DailyChart({ daily }: { daily: Earnings["daily"] }) {
  const max = Math.max(...daily.map((d) => Number(d.amount)), 1)
  return (
    <div>
      <div className="flex h-40 items-end gap-1.5">
        {daily.map((d) => {
          const amount = Number(d.amount)
          const pct = (amount / max) * 100
          return (
            <div key={d.date} className="group relative flex h-full flex-1 flex-col justify-end">
              <div
                className="w-full rounded-t-md bg-primary/80 transition-colors group-hover:bg-primary"
                style={{ height: `${Math.max(pct, amount > 0 ? 4 : 1)}%`, opacity: amount > 0 ? 1 : 0.25 }}
              />
              <span className="pointer-events-none absolute -top-9 left-1/2 z-10 hidden -translate-x-1/2 whitespace-nowrap rounded-md border bg-card px-2 py-1 text-[11px] font-semibold shadow group-hover:block">
                {DATE_LABEL.format(new Date(d.date))} · {money(d.amount)}
              </span>
            </div>
          )
        })}
      </div>
      <div className="mt-2 flex gap-1.5">
        {daily.map((d, i) => (
          <span key={d.date} className="flex-1 text-center text-[10px] text-muted-foreground">
            {i % 2 === (daily.length - 1) % 2 ? DAY_LABEL.format(new Date(d.date)).slice(0, 3) : ""}
          </span>
        ))}
      </div>
    </div>
  )
}

function PaymentChip({ state, method }: { state: string; method: string }) {
  if (state === "awaiting") {
    return <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-semibold text-amber-700 dark:text-amber-400">Awaiting payment</span>
  }
  return (
    <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-semibold text-primary">
      {method === "cash" ? "Paid cash" : "Paid in app"}
    </span>
  )
}

export default function EarningsPage() {
  const [data, setData] = useState<Earnings | null>(null)
  const [payoutReady, setPayoutReady] = useState<boolean | null>(null)
  const [settling, setSettling] = useState(false)
  const [settleError, setSettleError] = useState<string | null>(null)

  useEffect(() => {
    // Paystack sends the provider back with ?reference=… after settling what they owe.
    const params = new URLSearchParams(window.location.search)
    const reference = params.get("reference") ?? params.get("trxref")
    const load = () => getEarnings().then(setData)
    if (reference) {
      verifyBalance(reference)
        .catch(() => {})
        .finally(() => {
          window.history.replaceState(null, "", window.location.pathname)
          load()
        })
    } else {
      load()
    }
    getMyProfile()
      .then((p) => setPayoutReady(p.payout_ready))
      .catch(() => setPayoutReady(null))
  }, [])

  async function handleSettle() {
    setSettleError(null)
    setSettling(true)
    try {
      const { authorization_url } = await settleBalance()
      window.location.href = authorization_url
    } catch (err) {
      setSettleError(
        isAxiosError(err) && err.response?.data?.detail ? err.response.data.detail : "Couldn't start the payment. Please try again."
      )
      setSettling(false)
    }
  }

  if (!data) {
    return (
      <div className="flex justify-center py-16">
        <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
      </div>
    )
  }

  const owed = Number(data.owed_balance)
  const limit = Number(data.owed_limit)
  const blocked = owed >= limit
  const owedPct = Math.min(100, (owed / limit) * 100)

  return (
    <div className="space-y-6 pb-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Earnings</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          What you&apos;ve charged on finished jobs. FOMEC keeps {data.commission_percent}% of each job.
        </p>
      </div>

      {owed > 0 && (
        <div
          className={cn(
            "rounded-2xl border px-6 py-5",
            blocked ? "border-destructive/30 bg-destructive/5" : "border-amber-500/30 bg-amber-500/10"
          )}
        >
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="min-w-0">
              <p className={cn("flex items-center gap-2 text-sm font-bold", blocked ? "text-destructive" : "text-amber-800 dark:text-amber-300")}>
                <TriangleAlert className="h-4 w-4" />
                {blocked ? "You can't take new jobs until you settle this" : "You owe FOMEC commission from cash jobs"}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                When an owner pays you in cash, FOMEC&apos;s {data.commission_percent}% is added to what you owe. It&apos;s
                taken from your next in-app payment automatically, or you can pay it now. New jobs pause at {money(limit)}.
              </p>
            </div>
            <div className="text-right">
              <p className="text-2xl font-bold tracking-tight">{money(owed)}</p>
              <p className="text-[11px] text-muted-foreground">owed · limit {money(limit)}</p>
            </div>
          </div>
          <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-secondary">
            <div className={cn("h-full rounded-full", blocked ? "bg-destructive" : "bg-amber-500")} style={{ width: `${owedPct}%` }} />
          </div>
          <div className="mt-4 flex items-center gap-3">
            <Button size="sm" onClick={handleSettle} disabled={settling}>
              {settling ? <Loader2 className="h-4 w-4 animate-spin" /> : <CreditCard className="h-4 w-4" />}
              Pay {money(owed)} now
            </Button>
            {settleError && <p className="text-xs text-destructive">{settleError}</p>}
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard tone="emerald" icon={Banknote} label="Today" value={money(data.today)} />
        <StatCard tone="blue" icon={CalendarDays} label="This week" value={money(data.week)} />
        <StatCard tone="teal" icon={Calendar} label="This month" value={money(data.month)} hint={`${money(data.net_month)} after fees`} />
        <StatCard
          tone="amber"
          icon={Wallet}
          label="All time"
          value={money(data.all_time)}
          hint={`${data.jobs_completed} job${data.jobs_completed === 1 ? "" : "s"}`}
        />
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border bg-card px-6 py-5">
          <p className="flex items-center gap-2 text-xs font-semibold text-muted-foreground">
            <Clock className="h-3.5 w-3.5" />
            Awaiting payment
          </p>
          <p className="mt-2 text-xl font-bold">{money(data.awaiting_payment)}</p>
          <p className="text-xs text-muted-foreground">Finished, not yet paid by the owner</p>
        </div>
        <div className="rounded-2xl border bg-card px-6 py-5">
          <p className="flex items-center gap-2 text-xs font-semibold text-muted-foreground">
            <Percent className="h-3.5 w-3.5" />
            FOMEC commission ({data.commission_percent}%)
          </p>
          <p className="mt-2 text-xl font-bold">{money(data.commission_all_time)}</p>
          <p className="text-xs text-muted-foreground">{money(data.commission_month)} this month</p>
        </div>
        <div className="rounded-2xl border bg-card px-6 py-5">
          <p className="flex items-center gap-2 text-xs font-semibold text-muted-foreground">
            <Receipt className="h-3.5 w-3.5" />
            Your take, all time
          </p>
          <p className="mt-2 text-xl font-bold">{money(data.net_all_time)}</p>
          <p className="text-xs text-muted-foreground">After FOMEC&apos;s share</p>
        </div>
      </div>

      {payoutReady === false && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-dashed bg-card px-6 py-5">
          <div className="flex items-start gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent text-accent-foreground">
              <CreditCard className="h-4 w-4" />
            </span>
            <div>
              <p className="text-sm font-semibold">Add your Mobile Money to be paid in the app</p>
              <p className="text-xs text-muted-foreground">
                Without it owners can only pay you in cash — and you&apos;ll owe the commission yourself.
              </p>
            </div>
          </div>
          <Button size="sm" nativeButton={false} render={<Link href="/mechanic/business" />}>
            Add payout details
          </Button>
        </div>
      )}
      {payoutReady === true && (
        <p className="flex items-center gap-2 text-xs text-muted-foreground">
          <CheckCircle2 className="h-3.5 w-3.5 text-primary" />
          In-app payments are paid out to your Mobile Money.
        </p>
      )}

      <div className="rounded-2xl border bg-card px-7 py-8 sm:px-9">
        <div className="mb-5 flex items-center gap-2">
          <TrendingUp className="h-4 w-4 text-primary" />
          <h2 className="text-sm font-bold">Last 14 days</h2>
        </div>
        <DailyChart daily={data.daily} />
      </div>

      <div className="rounded-2xl border bg-card px-7 py-8 sm:px-9">
        <h2 className="text-sm font-bold">Recent jobs</h2>
        {data.recent.length === 0 ? (
          <p className="mt-4 text-sm text-muted-foreground">
            Nothing here yet — finished jobs and what you charged will show up here.
          </p>
        ) : (
          <ul className="mt-4 divide-y">
            {data.recent.map((job) => (
              <li key={job.id}>
                <Link
                  href={`/mechanic/jobs/${job.id}`}
                  className="flex items-center justify-between gap-4 py-3 transition-colors hover:text-primary"
                >
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold">{job.description}</span>
                    <span className="flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
                      {job.owner_name} · {DATE_LABEL.format(new Date(job.completed_at))}
                      <PaymentChip state={job.payment_state} method={job.payment_method} />
                    </span>
                  </span>
                  <span className="shrink-0 text-right">
                    <span className="block text-sm font-bold">{job.price ? money(job.price) : "—"}</span>
                    <span className="block text-[11px] text-muted-foreground">fee {money(job.commission)}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
