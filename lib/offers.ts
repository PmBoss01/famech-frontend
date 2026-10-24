// The timer for a request that's out with providers: it counts up from when the
// earliest still-open offer started, towards when the latest one lapses.
export function offerWindow(
  jobs: { status: string; offered_at: string | null; expires_at: string | null }[],
  fallbackSince: string
): { since: string; until: string } | null {
  const open = jobs.filter((j) => j.status === "pending" && j.expires_at)
  if (open.length === 0) return null
  const since = open.map((j) => j.offered_at ?? fallbackSince).sort()[0]
  const until = open.map((j) => j.expires_at as string).sort().slice(-1)[0]
  return { since, until }
}
