import { api } from "@/lib/api"
import { fetchAllPages } from "@/lib/pagination"
import type { Paginated, ServiceRequest } from "@/lib/types"

export async function createRequest(formData: FormData) {
  const { data } = await api.post<ServiceRequest>("/requests/requests/", formData)
  return data
}

export async function listMyRequests() {
  const { data } = await api.get<Paginated<ServiceRequest>>("/requests/requests/")
  return data.results
}

export async function getRequest(id: string) {
  const { data } = await api.get<ServiceRequest>(`/requests/requests/${id}/`)
  return data
}

export async function retryRequest(id: string) {
  const { data } = await api.post<ServiceRequest>(`/requests/requests/${id}/retry/`)
  return data
}

export async function cancelRequest(id: string, reason: string) {
  const { data } = await api.post<ServiceRequest>(`/requests/requests/${id}/cancel/`, { reason })
  return data
}

export function listAllMyRequests() {
  return fetchAllPages<ServiceRequest>("/requests/requests/")
}

// Owner pays for the finished job in app: returns the Paystack checkout URL.
export async function payRequest(id: string) {
  const { data } = await api.post<{ reference: string; authorization_url: string }>(`/requests/requests/${id}/pay/`)
  return data
}

export async function verifyRequestPayment(id: string, reference: string) {
  const { data } = await api.post<ServiceRequest>(`/requests/requests/${id}/verify_payment/`, { reference })
  return data
}

// Owner says they paid cash; `amount` is what they actually paid (defaults to the provider's figure).
export async function confirmCashPayment(id: string, amount?: number) {
  const { data } = await api.post<ServiceRequest>(
    `/requests/requests/${id}/cash_paid/`,
    amount !== undefined ? { amount: amount.toFixed(2) } : {}
  )
  return data
}

export interface RequestEdits {
  description: string
  location_landmark: string
  latitude: string
  longitude: string
  vehicle_make: string
  vehicle_model: string
  vehicle_year: number | null
}

// Change the details of an open (waiting or ongoing) request.
export async function updateRequest(id: string, edits: Partial<RequestEdits>) {
  const { data } = await api.patch<ServiceRequest>(`/requests/requests/${id}/`, edits)
  return data
}

// Remove an expired or cancelled request from the owner's lists.
export async function deleteRequest(id: string) {
  await api.delete(`/requests/requests/${id}/`)
}
