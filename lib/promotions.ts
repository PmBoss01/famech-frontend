import { api } from "@/lib/api"

export type VoucherStatus = "active" | "used" | "expired"

export interface Voucher {
  id: string
  code: string
  description: string
  // e.g. "50% off FOMEC's fee"
  label: string
  expires_at: string
  status: VoucherStatus
  used_at: string | null
  discount_applied: string | null
  created_at: string
}

export async function listMyDiscounts() {
  const { data } = await api.get<Voucher[]>("/promotions/")
  return data
}

export async function redeemCode(code: string) {
  const { data } = await api.post<Voucher>("/promotions/redeem/", { code })
  return data
}
