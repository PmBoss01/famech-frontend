import { api } from "@/lib/api"
import type { ReceivedRatings } from "@/lib/types"

export async function getReceivedRatings() {
  const { data } = await api.get<ReceivedRatings>("/requests/ratings/received/")
  return data
}
