import { api } from "@/lib/api"
import { clearStoredProviderType, setStoredProviderType } from "@/lib/provider"
import type { Role, ServiceCategory, User } from "@/lib/types"

export interface RegisterPayload {
  username: string
  email: string
  password: string
  role: Role
  phone_number: string
  first_name?: string
  last_name?: string
}

export type LoginResult = { twoFactorRequired: true; userId: string } | { twoFactorRequired: false; user: User }

function storeSession(access: string, refresh: string) {
  localStorage.setItem("access_token", access)
  localStorage.setItem("refresh_token", refresh)
}

export async function login(username: string, password: string): Promise<LoginResult> {
  const { data } = await api.post<
    { access: string; refresh: string } | { two_factor_required: true; user_id: string }
  >("/auth/token/", { username, password })

  if ("two_factor_required" in data) {
    return { twoFactorRequired: true, userId: data.user_id }
  }
  storeSession(data.access, data.refresh)
  const user = await me()
  localStorage.setItem("role", user.role)
  return { twoFactorRequired: false, user }
}

export async function verifyLoginOtp(userId: string, code: string): Promise<User> {
  const { data } = await api.post<{ access: string; refresh: string }>("/auth/verify-otp/", {
    user_id: userId,
    code,
  })
  storeSession(data.access, data.refresh)
  const user = await me()
  localStorage.setItem("role", user.role)
  return user
}

export async function register(payload: RegisterPayload, providerType?: ServiceCategory) {
  await api.post("/users/register/", payload)
  if (providerType) setStoredProviderType(providerType)
  // A brand-new account never has 2FA enabled yet, so this is always the
  // non-challenge branch — nothing here needs to handle twoFactorRequired.
  const result = await login(payload.username, payload.password)
  if (result.twoFactorRequired) {
    throw new Error("Unexpected two-factor challenge right after registration.")
  }
  return result.user
}

export async function me() {
  const { data } = await api.get<User>("/users/me/")
  return data
}

export async function updateMe(
  payload: Partial<
    Pick<
      User,
      | "first_name"
      | "last_name"
      | "phone_number"
      | "email"
      | "notifications_enabled"
      | "location_enabled"
      | "two_factor_enabled"
    >
  >
) {
  const { data } = await api.patch<User>("/users/me/", payload)
  return data
}

export async function uploadAvatar(file: File) {
  const formData = new FormData()
  formData.append("avatar", file)
  const { data } = await api.patch<User>("/users/me/", formData)
  return data
}

export async function clearAvatar() {
  const { data } = await api.patch<User>("/users/me/", { avatar: null })
  return data
}

export async function changePassword(currentPassword: string, newPassword: string) {
  await api.post("/users/change-password/", { current_password: currentPassword, new_password: newPassword })
}

export function logout() {
  localStorage.removeItem("access_token")
  localStorage.removeItem("refresh_token")
  localStorage.removeItem("role")
  clearStoredProviderType()
}

export async function requestPasswordReset(email: string) {
  await api.post("/users/password-reset/", { email })
}

export async function confirmPasswordReset(uid: string, token: string, newPassword: string) {
  await api.post("/users/password-reset/confirm/", { uid, token, new_password: newPassword })
}

export function getStoredRole(): Role | null {
  if (typeof window === "undefined") return null
  return localStorage.getItem("role") as Role | null
}

export function isAuthenticated(): boolean {
  if (typeof window === "undefined") return false
  return Boolean(localStorage.getItem("access_token"))
}
