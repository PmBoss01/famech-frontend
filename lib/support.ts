import { api } from "@/lib/api"
import type { Paginated, SupportMessage } from "@/lib/types"

export async function listSupportMessages() {
  const { data } = await api.get<Paginated<SupportMessage>>("/support/messages/")
  return data.results
}

export async function sendSupportMessage(body: string) {
  const { data } = await api.post<SupportMessage>("/support/messages/", { body })
  return data
}
