import { api } from "@/lib/api"
import type { Paginated } from "@/lib/types"

/** Walks every page of a DRF-paginated list endpoint and returns all results.
 * Plain list calls only ever return the first page (20 items), which silently
 * hides older records — use this where the full set matters (history, stats). */
export async function fetchAllPages<T>(path: string, params: Record<string, string> = {}): Promise<T[]> {
  const results: T[] = []
  for (let page = 1; page <= 50; page++) {
    const { data } = await api.get<Paginated<T>>(path, { params: { ...params, page: String(page), page_size: "100" } })
    results.push(...data.results)
    if (!data.next) break
  }
  return results
}
