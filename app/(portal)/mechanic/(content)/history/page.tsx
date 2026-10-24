"use client"

import { useEffect, useMemo, useState } from "react"
import Link from "next/link"
import {
  Banknote,
  Briefcase,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock,
  Hourglass,
  Image as ImageIcon,
  Loader2,
  MapPin,
  Mic,
  Navigation,
  Search,
  User,
  X,
  XCircle,
} from "lucide-react"

import { StatCard } from "@/components/portal/StatCard"
import { Pagination } from "@/components/ui/pagination"
import { listAllMyJobs } from "@/lib/jobs"
import { cn } from "@/lib/utils"
import type { Job, JobStatus } from "@/lib/types"

type Filter = "all" | "completed" | "missed" | "cancelled"

const FILTERS: { value: Filter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "completed", label: "Completed" },
  { value: "missed", label: "Declined & missed" },
  { value: "cancelled", label: "Cancelled" },
]

const HISTORY_STATUSES = ["accepted", "completed", "declined", "expired", "taken", "cancelled"] as const

const PAGE_SIZE = 10

const MONTH = new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric" })
const DAY_TIME = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })

const money = (n: number) => `GHS ${n.toLocaleString("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

// One look per outcome: node icon, badge label, colours.
const OUTCOME: Record<
  Extract<JobStatus, (typeof HISTORY_STATUSES)[number]>,
  { label: string; icon: typeof Check; node: string; badge: string }
> = {
  completed: {
    label: "Completed",
    icon: Check,
    node: "border-primary text-primary",
    badge: "bg-primary/10 text-primary",
  },
  accepted: {
    label: "In progress",
    icon: Clock,
    node: "border-blue-500 text-blue-600 dark:text-blue-400",
    badge: "bg-blue-500/10 text-blue-600 dark:text-blue-400",
  },
  declined: {
    label: "Declined",
    icon: X,
    node: "border-border text-muted-foreground",
    badge: "bg-secondary text-secondary-foreground",
  },
  taken: {
    label: "Taken by another provider",
    icon: Check,
    node: "border-border text-muted-foreground",
    badge: "bg-secondary text-secondary-foreground",
  },
  expired: {
    label: "Missed",
    icon: Hourglass,
    node: "border-amber-500/60 text-amber-600 dark:text-amber-400",
    badge: "bg-amber-500/10 text-amber-700 dark:text-amber-400",
  },
  cancelled: {
    label: "Cancelled by customer",
    icon: X,
    node: "border-destructive/50 text-destructive",
    badge: "bg-destructive/10 text-destructive",
  },
}

function matches(job: Job, filter: Filter) {
  if (filter === "all") return true
  if (filter === "completed") return job.status === "completed"
  if (filter === "cancelled") return job.status === "cancelled"
  return job.status === "declined" || job.status === "expired" || job.status === "taken"
}

function HistoryItem({ job }: { job: Job }) {
  const outcome = OUTCOME[job.status as keyof typeof OUTCOME]
  const Icon = outcome.icon
  const showCustomer = (job.status === "completed" || job.status === "accepted") && job.owner_name
  const when = job.completed_at ?? job.responded_at ?? job.created_at

  return (
    <li className="relative pl-12">
      <span className={cn("absolute left-0 top-4 z-10 flex h-9 w-9 items-center justify-center rounded-full border-2 bg-card", outcome.node)}>
        <Icon className="h-4 w-4" />
      </span>

      <Link
        href={`/mechanic/jobs/${job.id}`}
        className="group block rounded-2xl border bg-card px-5 py-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="line-clamp-2 text-sm font-semibold leading-snug">{job.request.description}</p>
            <p className="mt-1 text-xs text-muted-foreground">{DAY_TIME.format(new Date(when))}</p>
          </div>
          <div className="flex shrink-0 flex-col items-end gap-1.5">
            <span className={cn("rounded-full px-2.5 py-0.5 text-[11px] font-semibold", outcome.badge)}>{outcome.label}</span>
            {job.price && (job.status === "completed" || job.status === "accepted") && (
              <span className="text-sm font-bold">GHS {job.price}</span>
            )}
          </div>
        </div>

        {showCustomer && (
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t pt-3 text-xs">
            <span className="flex items-center gap-1.5 font-semibold">
              <User className="h-3.5 w-3.5 text-muted-foreground" />
              {job.owner_name}
            </span>
            {job.status === "completed" && (
              <span className="ml-auto text-muted-foreground">
                {job.is_paid ? "Lead fee paid" : "Lead fee not paid"}
              </span>
            )}
          </div>
        )}

        {job.status === "cancelled" && job.cancel_reason && (
          <p className="mt-3 border-t pt-3 text-xs text-muted-foreground">
            <span className="font-semibold text-foreground">Customer&apos;s reason:</span> {job.cancel_reason}
          </p>
        )}

        <div className="mt-3 flex items-center gap-3 text-xs text-muted-foreground">
          {job.distance_km !== null && (
            <span className="flex shrink-0 items-center gap-1">
              <Navigation className="h-3.5 w-3.5" />
              {job.distance_km < 0.1 ? "On your doorstep" : `${job.distance_km} km away`}
            </span>
          )}
          {job.request.location_landmark && (
            <span className="flex min-w-0 items-center gap-1">
              <MapPin className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{job.request.location_landmark}</span>
            </span>
          )}
          {job.request.photo && <ImageIcon className="h-3.5 w-3.5 shrink-0" aria-label="Photo attached" />}
          {job.request.audio && <Mic className="h-3.5 w-3.5 shrink-0" aria-label="Voice note attached" />}
          <ChevronRight className="ml-auto h-4 w-4 shrink-0 transition-transform group-hover:translate-x-0.5" />
        </div>
      </Link>
    </li>
  )
}

export default function MechanicHistoryPage() {
  const [jobs, setJobs] = useState<Job[] | null>(null)
  const [filter, setFilter] = useState<Filter>("all")
  const [query, setQuery] = useState("")
  const [page, setPage] = useState(1)

  useEffect(() => {
    Promise.all(HISTORY_STATUSES.map((status) => listAllMyJobs(status)))
      .then((lists) => setJobs(lists.flat()))
      .catch(() => setJobs([]))
  }, [])

  const stats = useMemo(() => {
    const all = jobs ?? []
    const completed = all.filter((j) => j.status === "completed")
    const earned = completed.reduce((sum, j) => sum + (j.price ? Number(j.price) : 0), 0)
    const notTaken = all.filter((j) => j.status === "declined" || j.status === "expired" || j.status === "taken").length
    return { total: all.length, completed: completed.length, notTaken, earned }
  }, [jobs])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    const when = (j: Job) => j.completed_at ?? j.responded_at ?? j.created_at
    return (jobs ?? [])
      .filter((j) => matches(j, filter))
      .filter(
        (j) =>
          !q ||
          j.request.description.toLowerCase().includes(q) ||
          j.request.location_landmark.toLowerCase().includes(q) ||
          (j.owner_name ?? "").toLowerCase().includes(q)
      )
      .sort((a, b) => when(b).localeCompare(when(a)))
  }, [jobs, filter, query])

  // Only the current page is grouped by month and rendered.
  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const currentPage = Math.min(page, pageCount)
  const groups = useMemo(() => {
    const byMonth = new Map<string, Job[]>()
    filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE).forEach((j) => {
      const key = MONTH.format(new Date(j.completed_at ?? j.responded_at ?? j.created_at))
      byMonth.set(key, [...(byMonth.get(key) ?? []), j])
    })
    return [...byMonth.entries()]
  }, [filtered, currentPage])

  return (
    <div className="space-y-6 pb-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">History</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Every job you&apos;ve completed, declined, missed or had cancelled. New requests wait on your dashboard.
        </p>
      </div>

      {jobs === null && (
        <div className="flex justify-center py-16">
          <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
        </div>
      )}

      {jobs && (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatCard tone="blue" icon={Briefcase} label="Jobs" value={String(stats.total)} hint="Offered to you" />
            <StatCard tone="emerald" icon={CheckCircle2} label="Completed" value={String(stats.completed)} hint="Done" />
            <StatCard tone="amber" icon={XCircle} label="Not taken" value={String(stats.notTaken)} hint="Declined, missed or taken" />
            <StatCard tone="teal" icon={Banknote} label="Earned" value={money(stats.earned)} hint="On completed jobs" />
          </div>

          {jobs.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-1 rounded-xl bg-secondary p-1">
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
                  placeholder="Search jobs or customers"
                  className="w-full bg-transparent outline-none placeholder:text-muted-foreground"
                />
              </div>
            </div>
          )}

          {jobs.length === 0 && (
            <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed bg-card px-6 py-16 text-center">
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-accent text-accent-foreground">
                <Briefcase className="h-5 w-5" />
              </span>
              <p className="text-sm font-semibold">No past jobs yet</p>
              <p className="max-w-xs text-xs text-muted-foreground">
                Once you&apos;ve handled a request, it&apos;s kept here with what you quoted and how it ended.
              </p>
            </div>
          )}

          {jobs.length > 0 && groups.length === 0 && (
            <p className="rounded-2xl border border-dashed p-8 text-center text-sm text-muted-foreground">
              No jobs match that filter.
            </p>
          )}

          <div className="space-y-8">
            {groups.map(([month, items]) => (
              <section key={month}>
                <h2 className="mb-3 text-xs font-bold uppercase tracking-wide text-muted-foreground">{month}</h2>
                <ul className="relative space-y-3 before:absolute before:bottom-4 before:left-[17px] before:top-4 before:w-0.5 before:bg-border">
                  {items.map((job) => (
                    <HistoryItem key={job.id} job={job} />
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
