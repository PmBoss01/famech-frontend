import { api } from "@/lib/api"
import type { JobChatMessage } from "@/lib/types"

export async function listJobMessages(jobId: string) {
  const { data } = await api.get<JobChatMessage[]>(`/requests/jobs/${jobId}/messages/`)
  return data
}

export async function sendJobMessage(jobId: string, body: string) {
  const { data } = await api.post<JobChatMessage>(`/requests/jobs/${jobId}/messages/`, { body })
  return data
}
