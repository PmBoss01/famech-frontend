import { api } from "@/lib/api"
import type { GuestSupportMessage, Paginated, SupportMessage } from "@/lib/types"

export async function listSupportMessages() {
  const { data } = await api.get<Paginated<SupportMessage>>("/support/messages/")
  return data.results
}

export async function sendSupportMessage(body: string) {
  const { data } = await api.post<SupportMessage>("/support/messages/", { body })
  return data
}

export async function listGuestSupportMessages(conversationToken: string) {
  const { data } = await api.get<Paginated<GuestSupportMessage>>("/support/guest-messages/", {
    params: { token: conversationToken },
  })
  return data.results
}

export async function sendGuestSupportMessage(params: {
  conversationToken: string
  guestName: string
  guestEmail: string
  body: string
}) {
  const { data } = await api.post<GuestSupportMessage>("/support/guest-messages/", {
    conversation_token: params.conversationToken,
    guest_name: params.guestName,
    guest_email: params.guestEmail,
    body: params.body,
  })
  return data
}
