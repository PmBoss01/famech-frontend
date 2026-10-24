"use client"

import { useEffect, useState } from "react"
import { BadgeCheck, Loader2, MessageSquareText, Star } from "lucide-react"

import { Stars } from "@/components/ratings/Stars"
import { getReceivedRatings } from "@/lib/ratings"
import type { ReceivedRatings } from "@/lib/types"

const DATE_LABEL = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric" })

export default function ReviewsPage() {
  const [data, setData] = useState<ReceivedRatings | null>(null)

  useEffect(() => {
    getReceivedRatings().then(setData)
  }, [])

  if (!data) {
    return (
      <div className="flex justify-center py-16">
        <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
      </div>
    )
  }

  const average = data.average ? Number(data.average) : null
  const maxCount = Math.max(...Object.values(data.distribution), 1)

  return (
    <div className="space-y-6 pb-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Reviews</h1>
        <p className="mt-1 text-sm text-muted-foreground">What car owners say about your work.</p>
      </div>

      <div className="grid gap-6 rounded-2xl border bg-card px-7 py-9 sm:grid-cols-[auto_1fr] sm:px-9">
        <div className="flex flex-col items-center justify-center text-center sm:pr-8">
          <p className="text-5xl font-bold tracking-tight">{average !== null ? average.toFixed(1) : "—"}</p>
          <div className="mt-2">
            <Stars value={average} />
          </div>
          <p className="mt-1.5 text-xs text-muted-foreground">
            {data.count === 0 ? "No reviews yet" : `${data.count} review${data.count === 1 ? "" : "s"}`}
          </p>
        </div>

        <div className="space-y-1.5">
          {([5, 4, 3, 2, 1] as const).map((n) => {
            const count = data.distribution[String(n) as "1" | "2" | "3" | "4" | "5"]
            return (
              <div key={n} className="flex items-center gap-2.5 text-xs">
                <span className="flex w-7 items-center gap-0.5 font-semibold">
                  {n}
                  <Star className="h-3 w-3 fill-primary text-primary" />
                </span>
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-secondary">
                  <div className="h-full rounded-full bg-primary" style={{ width: `${(count / maxCount) * 100}%` }} />
                </div>
                <span className="w-6 text-right tabular-nums text-muted-foreground">{count}</span>
              </div>
            )
          })}
        </div>
      </div>

      {data.average !== null && data.count < 15 && (
        <div className="flex items-start gap-3 rounded-2xl border border-primary/25 bg-accent/50 px-5 py-4">
          <BadgeCheck className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
          <div>
            <p className="text-sm font-semibold">Your rating starts at 1 star</p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              FOMEC gives every verified provider one star so car owners can see you&apos;ve been checked. Reviews
              from different customers then lift it gradually — it takes around 15 five-star reviews to reach 4 stars,
              so one review never changes it overnight.
            </p>
          </div>
        </div>
      )}

      <div className="rounded-2xl border bg-card px-7 py-8 sm:px-9">
        <h2 className="flex items-center gap-2 text-sm font-bold">
          <MessageSquareText className="h-4 w-4 text-primary" />
          Customer reviews
        </h2>
        {data.results.length === 0 ? (
          <p className="mt-4 text-sm text-muted-foreground">
            No reviews yet. After you complete a job, the car owner is asked to rate it.
          </p>
        ) : (
          <ul className="mt-4 divide-y">
            {data.results.map((r) => (
              <li key={r.id} className="py-4 first:pt-0 last:pb-0">
                <div className="flex items-center justify-between gap-3">
                  <Stars value={r.score} />
                  <span className="text-xs text-muted-foreground">{DATE_LABEL.format(new Date(r.created_at))}</span>
                </div>
                {r.comment && <p className="mt-2 text-sm leading-relaxed">{r.comment}</p>}
                <p className="mt-1.5 text-xs text-muted-foreground">
                  {r.rater_name} ·{" "}
                  {r.job_description.length > 60 ? `${r.job_description.slice(0, 60)}…` : r.job_description}
                </p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
