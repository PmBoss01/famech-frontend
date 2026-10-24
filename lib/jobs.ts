import { api } from "@/lib/api"
import { fetchAllPages } from "@/lib/pagination"
import type { CommissionBalance, Earnings, Job, JobStatus, Paginated, Rating } from "@/lib/types"

export async function listMyJobs(status?: JobStatus) {
  const { data } = await api.get<Paginated<Job>>("/requests/jobs/", {
    params: status ? { status } : undefined,
  })
  return data.results
}

export async function getJob(id: string) {
  const { data } = await api.get<Job>(`/requests/jobs/${id}/`)
  return data
}

export async function acceptJob(id: string) {
  const { data } = await api.post<Job>(`/requests/jobs/${id}/accept/`)
  return data
}

export async function declineJob(id: string) {
  const { data } = await api.post<Job>(`/requests/jobs/${id}/decline/`)
  return data
}

// Work done: the provider names what they charged; payment is then settled with the owner.
export async function finishJob(id: string, amount: number) {
  const { data } = await api.post<Job>(`/requests/jobs/${id}/finish/`, { amount: amount.toFixed(2) })
  return data
}

export async function rateJob(id: string, payload: { score: number; comment?: string }) {
  const { data } = await api.post<Rating>(`/requests/jobs/${id}/rate/`, payload)
  return data
}

export async function sendJobLocation(id: string, latitude: number, longitude: number) {
  await api.post(`/requests/jobs/${id}/location/`, {
    latitude: latitude.toFixed(6),
    longitude: longitude.toFixed(6),
  })
}

export async function getEarnings() {
  const { data } = await api.get<Earnings>("/requests/jobs/earnings/")
  return data
}

export function listAllMyJobs(status: JobStatus) {
  return fetchAllPages<Job>("/requests/jobs/", { status })
}

export async function getBalance() {
  const { data } = await api.get<CommissionBalance>("/requests/jobs/balance/")
  return data
}

// Returns the Paystack checkout URL to send the provider to.
export async function settleBalance() {
  const { data } = await api.post<{ reference: string; authorization_url: string }>("/requests/jobs/settle_balance/")
  return data
}

export async function verifyBalance(reference: string) {
  const { data } = await api.post<CommissionBalance>("/requests/jobs/verify_balance/", { reference })
  return data
}
