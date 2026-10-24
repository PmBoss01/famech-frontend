"use client"

import { useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { Banknote, Check, CheckCircle2, ChevronRight, ClipboardList, History, Image as ImageIcon, Loader2, MapPin, Mic, Search, Star, X, XCircle } from "lucide-react"

import { StatCard } from "@/components/portal/StatCard"
import { Pagination } from "@/components/ui/pagination"
import { Stars } from "@/components/ratings/Stars"
import { PROVIDER_LABELS } from "@/lib/provider"
import { listAllMyRequests } from "@/lib/requests"
import { cn } from "@/lib/utils"
import type { ServiceRequest } from "@/lib/types"

type Filter = "all" | "completed" | "cancelled"

const FILTERS: { value: Filter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "completed", label: "Completed" },
  { value: "cancelled", label: "Cancelled" },
]

const PAGE_SIZE = 10

const MONTH = new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric" })
const DAY_TIME = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })

const money = (n: number) => `GHS ${n.toLocaleString("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

function HistoryItem({ request }: { request: ServiceRequest }) {
  const done = request.status === "completed"
  const job = request.jobs.find((j) => j.status === "completed" || j.status === "accepted")

  return (
    <li className="relative pl-12">
      {/* Timeline node */}
      <span
        className={cn(
          "absolute left-0 top-4 z-10 flex h-9 w-9 items-center justify-center rounded-full border-2 bg-card",
          done ? "border-primary text-primary" : "border-destructive/50 text-destructive"
        )}
      >
        {done ? <Check className="h-4 w-4" /> : <X className="h-4 w-4" />}
      </span>

      <Link
        href={`/owner/requests/${request.id}`}
        className="group block rounded-2xl border bg-card px-5 py-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="line-clamp-2 text-sm font-semibold leading-snug">{request.description}</p>
            <p className="mt-1 text-xs text-muted-foreground">
              {DAY_TIME.format(new Date(request.created_at))} · {PROVIDER_LABELS[request.service_category]}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            {done && job?.price && <span className="text-sm font-bold">GHS {job.price}</span>}
            <span
              className={cn(
                "rounded-full px-2.5 py-0.5 text-[11px] font-semibold",
                done ? "bg-primary/10 text-primary" : "bg-destructive/10 text-destructive"
              )}
            >
              {done ? "Completed" : "Cancelled"}
            </span>
          </div>
        </div>

        {done && job && (
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 border-t pt-3">
            <span className="flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center overflow-hidden rounded-full bg-accent text-xs font-bold text-accent-foreground">
                {job.mechanic_avatar ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={job.mechanic_avatar} alt="" className="h-full w-full object-cover" />
                ) : (
                  job.mechanic_name[0]?.toUpperCase()
                )}
              </span>
              <span className="text-xs font-semibold">{job.mechanic_name}</span>
            </span>
            <Stars value={job.mechanic_rating_avg ? Number(job.mechanic_rating_avg) : null} count={job.mechanic_rating_count} />
            <span className="ml-auto text-xs">
              {job.rated_by_me ? (
                <span className="flex items-center gap-1 text-muted-foreground">
                  <Star className="h-3 w-3 fill-primary text-primary" />
                  You rated this job
                </span>
              ) : (
                <span className="font-semibold text-primary">Rate this provider</span>
              )}
            </span>
          </div>
        )}

        {!done && request.cancel_reason && (
          <p className="mt-3 border-t pt-3 text-xs text-muted-foreground">
            <span className="font-semibold text-foreground">Reason:</span> {request.cancel_reason}
          </p>
        )}

        <div className="mt-3 flex items-center gap-2 text-xs text-muted-foreground">
          {request.location_landmark && (
            <span className="flex min-w-0 items-center gap-1">
              <MapPin className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{request.location_landmark}</span>
            </span>
          )}
          {request.photo && <ImageIcon className="h-3.5 w-3.5 shrink-0" aria-label="Photo attached" />}
          {request.audio && <Mic className="h-3.5 w-3.5 shrink-0" aria-label="Voice note attached" />}
          <ChevronRight className="ml-auto h-4 w-4 shrink-0 transition-transform group-hover:translate-x-0.5" />
        </div>
      </Link>
    </li>
  )
}

export default function OwnerHistoryPage() {
  const [requests, setRequests] = useState<ServiceRequest[] | null>(null)
  const [filter, setFilter] = useState<Filter>("all")
  const [query, setQuery] = useState("")
  const [page, setPage] = useState(1)

  useEffect(() => {
    // History is the record of what's finished — anything still pending or in
    // progress lives under "Active requests" instead.
    listAllMyRequests()
      .then((all) => setRequests(all.filter((r) => r.status === "completed" || r.status === "cancelled")))
      .catch(() => setRequests([]))
  }, [])

  const stats = useMemo(() => {
    const all = requests ?? []
    const completed = all.filter((r) => r.status === "completed")
    const spent = completed.reduce((sum, r) => {
      const job = r.jobs.find((j) => j.status === "completed")
      return sum + (job?.price ? Number(job.price) : 0)
    }, 0)
    return { total: all.length, completed: completed.length, cancelled: all.length - completed.length, spent }
  }, [requests])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return (requests ?? [])
      .filter((r) => filter === "all" || r.status === filter)
      .filter((r) => !q || r.description.toLowerCase().includes(q) || r.location_landmark.toLowerCase().includes(q))
      .sort((a, b) => b.created_at.localeCompare(a.created_at))
  }, [requests, filter, query])

  // Only the current page is grouped by month and rendered.
  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const currentPage = Math.min(page, pageCount)
  const groups = useMemo(() => {
    const byMonth = new Map<string, ServiceRequest[]>()
    filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE).forEach((r) => {
      const key = MONTH.format(new Date(r.created_at))
      byMonth.set(key, [...(byMonth.get(key) ?? []), r])
    })
    return [...byMonth.entries()]
  }, [filtered, currentPage])

  return (
    <div className="mx-auto max-w-3xl space-y-6 px-5 pb-10 pt-8 sm:px-8 sm:pt-10">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">History</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          A record of every request you&apos;ve completed or cancelled. Ones still in progress are under Active requests.
        </p>
      </div>

      {requests === null && (
        <div className="flex justify-center py-16">
          <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
        </div>
      )}

      {requests && (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatCard tone="blue" icon={ClipboardList} label="Total" value={String(stats.total)} hint="Finished requests" />
            <StatCard tone="emerald" icon={CheckCircle2} label="Completed" value={String(stats.completed)} hint="Fixed" />
            <StatCard tone="amber" icon={XCircle} label="Cancelled" value={String(stats.cancelled)} hint="Called off" />
            <StatCard tone="teal" icon={Banknote} label="Spent" value={money(stats.spent)} hint="On completed jobs" />
          </div>

          {requests.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex gap-1 rounded-xl bg-secondary p-1">
                {FILTERS.map((f) => (
                  <button
                    key={f.value}
                    type="button"
                    onClick={() => {
                      setFilter(f.value)
                      setPage(1)
                    }}
                    className={cn(
                      "cursor-pointer rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors",
                      filter === f.value ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
              <div className="flex w-full items-center gap-1.5 rounded-xl border px-3 py-2 text-xs focus-within:ring-2 focus-within:ring-ring/50 sm:w-64">
                <Search className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                <input
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value)
                    setPage(1)
                  }}
                  placeholder="Search your requests"
                  className="w-full bg-transparent outline-none placeholder:text-muted-foreground"
                />
              </div>
            </div>
          )}

          {requests.length === 0 && (
            <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed bg-card px-6 py-16 text-center">
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-accent text-accent-foreground">
                <History className="h-5 w-5" />
              </span>
              <p className="text-sm font-semibold">Nothing in your history yet</p>
              <p className="max-w-xs text-xs text-muted-foreground">
                Once a request is completed or cancelled, it&apos;s kept here so you can look back at it any time.
              </p>
            </div>
          )}

          {requests.length > 0 && groups.length === 0 && (
            <p className="rounded-2xl border border-dashed p-8 text-center text-sm text-muted-foreground">
              No requests match that filter.
            </p>
          )}

          <div className="space-y-8">
            {groups.map(([month, items]) => (
              <section key={month}>
                <h2 className="mb-3 text-xs font-bold uppercase tracking-wide text-muted-foreground">{month}</h2>
                <ul className="relative space-y-3 before:absolute before:bottom-4 before:left-[17px] before:top-4 before:w-0.5 before:bg-border">
                  {items.map((request) => (
                    <HistoryItem key={request.id} request={request} />
                  ))}
                </ul>
              </section>
            ))}
          </div>

          <Pagination
            page={currentPage}
            pageSize={PAGE_SIZE}
            total={filtered.length}
            onPageChange={(p) => {
              setPage(p)
              window.scrollTo({ top: 0, behavior: "smooth" })
            }}
          />
        </>
      )}
    </div>
  )
}
