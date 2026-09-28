import { isAxiosError } from "axios"

import { api } from "@/lib/api"
import type { IdentityVerification } from "@/lib/types"

export async function getMyVerification(): Promise<IdentityVerification | null> {
  try {
    const { data } = await api.get<IdentityVerification>("/users/verification/")
    return data
  } catch (err) {
    if (isAxiosError(err) && err.response?.status === 404) return null
    throw err
  }
}

export async function submitVerification(formData: FormData) {
  const { data } = await api.post<IdentityVerification>("/users/verification/", formData)
  return data
}

export async function resubmitVerification(formData: FormData) {
  const { data } = await api.patch<IdentityVerification>("/users/verification/", formData)
  return data
}
