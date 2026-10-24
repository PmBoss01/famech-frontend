import { api } from "@/lib/api"

export interface AdminNotification {
  id: string
  title: string
  body: string
  link: string
  // A promo code carried by this notification (the bell offers a copy button).
  code: string
  created_at: string
  is_read: boolean
}

export async function listNotifications() {
  const { data } = await api.get<AdminNotification[]>("/notifications/")
  return data
}

export async function markNotificationsRead() {
  await api.post("/notifications/read/")
}
