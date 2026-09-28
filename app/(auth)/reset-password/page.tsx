"use client"

import { Suspense, useMemo, useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import Link from "next/link"
import { Check, Loader2, X } from "lucide-react"
import { isAxiosError } from "axios"

import { AuthCard } from "@/components/auth/AuthCard"
import { AuthError } from "@/components/auth/AuthError"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { PasswordInput } from "@/components/ui/password-input"
import { confirmPasswordReset } from "@/lib/auth"
import { cn } from "@/lib/utils"

const PASSWORD_RULES: { key: string; label: string; test: (p: string) => boolean }[] = [
  { key: "length", label: "At least 8 characters", test: (p) => p.length >= 8 },
  { key: "upper", label: "One uppercase letter", test: (p) => /[A-Z]/.test(p) },
  { key: "lower", label: "One lowercase letter", test: (p) => /[a-z]/.test(p) },
  { key: "number", label: "One number", test: (p) => /[0-9]/.test(p) },
  { key: "symbol", label: "One symbol", test: (p) => /[^A-Za-z0-9]/.test(p) },
]

function ResetPasswordForm() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const uid = searchParams.get("uid")
  const token = searchParams.get("token")

  const [password, setPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [done, setDone] = useState(false)

  const passwordChecks = useMemo(
    () => PASSWORD_RULES.map((rule) => ({ ...rule, passed: rule.test(password) })),
    [password]
  )

  if (!uid || !token) {
    return (
      <AuthCard title="Invalid reset link" subtitle="This password reset link is missing or malformed">
        <p className="text-center text-sm text-muted-foreground">
          Request a new one from the{" "}
          <Link href="/forgot-password" className="font-medium text-primary hover:underline">
            forgot password
          </Link>{" "}
          page.
        </p>
      </AuthCard>
    )
  }

  if (done) {
    return (
      <AuthCard title="Password reset" subtitle="You can now sign in with your new password">
        <Button className="w-full" onClick={() => router.push("/login")}>
          Go to sign in
        </Button>
      </AuthCard>
    )
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    const errors: Record<string, string> = {}
    if (!password) errors.password = "Password is required."
    else if (!passwordChecks.every((rule) => rule.passed)) errors.password = "Password doesn't meet all requirements below."
    if (!confirmPassword) errors.confirmPassword = "Please confirm your password."
    else if (confirmPassword !== password) errors.confirmPassword = "Passwords do not match."
    setFieldErrors(errors)
    if (Object.keys(errors).length > 0) return

    setLoading(true)
    try {
      await confirmPasswordReset(uid!, token!, password)
      setDone(true)
    } catch (err) {
      if (isAxiosError(err) && err.response?.data?.detail) {
        setError(err.response.data.detail)
      } else {
        setError("Could not reset your password. The link may have expired.")
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthCard title="Set a new password" subtitle="Choose a strong password for your FOMEC account">
      {error && <AuthError message={error} onDismiss={() => setError(null)} />}
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <div className="space-y-2">
          <Label htmlFor="password" required>
            New password
          </Label>
          <PasswordInput
            id="password"
            placeholder="Create a strong password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            aria-invalid={Boolean(fieldErrors.password)}
            autoFocus
          />
          <ul className="grid grid-cols-1 gap-1 sm:grid-cols-2">
            {passwordChecks.map((rule) => (
              <li
                key={rule.key}
                className={cn(
                  "flex items-center gap-1.5 text-xs",
                  rule.passed ? "text-primary" : "text-muted-foreground"
                )}
              >
                {rule.passed ? <Check className="h-3 w-3" /> : <X className="h-3 w-3" />}
                {rule.label}
              </li>
            ))}
          </ul>
          {fieldErrors.password && <p className="text-xs text-destructive">{fieldErrors.password}</p>}
        </div>
        <div className="space-y-2">
          <Label htmlFor="confirm_password" required>
            Confirm new password
          </Label>
          <PasswordInput
            id="confirm_password"
            placeholder="Re-enter your password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            aria-invalid={Boolean(fieldErrors.confirmPassword)}
          />
          {fieldErrors.confirmPassword && <p className="text-xs text-destructive">{fieldErrors.confirmPassword}</p>}
        </div>
        <Button type="submit" className="w-full" disabled={loading}>
          {loading && <Loader2 className="h-4 w-4 animate-spin" />}
          Reset password
        </Button>
      </form>
    </AuthCard>
  )
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={null}>
      <ResetPasswordForm />
    </Suspense>
  )
}
