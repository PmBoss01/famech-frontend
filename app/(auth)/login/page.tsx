"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { Loader2 } from "lucide-react"
import { isAxiosError } from "axios"

import { AuthCard } from "@/components/auth/AuthCard"
import { AuthError } from "@/components/auth/AuthError"
import { AuthSplash } from "@/components/auth/AuthSplash"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { PasswordInput } from "@/components/ui/password-input"
import { login, verifyLoginOtp } from "@/lib/auth"

// Only the username is ever persisted — a password (even a "remembered" one)
// should never be written to localStorage/cookies in plain form, so "Remember
// me" here means "remember who I am," not "remember my password."
const REMEMBERED_USERNAME_KEY = "fomec_remembered_username"

export default function LoginPage() {
  const router = useRouter()
  const [username, setUsername] = useState("")
  const [password, setPassword] = useState("")
  const [rememberMe, setRememberMe] = useState(false)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [showSplash, setShowSplash] = useState(false)

  // Set once the password step succeeds for a 2FA-enabled account — switches
  // the card over to the code-entry step instead of navigating on.
  const [otpUserId, setOtpUserId] = useState<string | null>(null)
  const [otpCode, setOtpCode] = useState("")
  const [otpLoading, setOtpLoading] = useState(false)
  const [otpError, setOtpError] = useState<string | null>(null)

  useEffect(() => {
    // localStorage only exists client-side, so this can't be read during the
    // server render — syncing it into state after mount (not a bug) is the
    // only way to prefill the remembered username.
    const remembered = localStorage.getItem(REMEMBERED_USERNAME_KEY)
    if (remembered) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setUsername(remembered)
      setRememberMe(true)
    }
  }, [])

  function validate(): Record<string, string> {
    const errors: Record<string, string> = {}
    if (!username.trim()) errors.username = "Username is required."
    if (!password) errors.password = "Password is required."
    return errors
  }

  function finishLogin() {
    if (rememberMe) {
      localStorage.setItem(REMEMBERED_USERNAME_KEY, username)
    } else {
      localStorage.removeItem(REMEMBERED_USERNAME_KEY)
    }
    setShowSplash(true)
    setTimeout(() => router.push("/dashboard"), 2400)
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    const errors = validate()
    setFieldErrors(errors)
    if (Object.keys(errors).length > 0) return

    setLoading(true)
    try {
      const result = await login(username, password)
      if (result.twoFactorRequired) {
        setOtpUserId(result.userId)
        setLoading(false)
        return
      }
      finishLogin()
    } catch {
      setError("Incorrect username or password.")
      setLoading(false)
    }
  }

  async function handleVerifyOtp(e: React.FormEvent) {
    e.preventDefault()
    if (!otpUserId) return
    setOtpError(null)
    setOtpLoading(true)
    try {
      await verifyLoginOtp(otpUserId, otpCode.trim())
      finishLogin()
    } catch (err) {
      setOtpError(
        isAxiosError(err) && err.response?.data?.detail ? err.response.data.detail : "Couldn't verify that code."
      )
      setOtpLoading(false)
    }
  }

  if (showSplash) {
    return <AuthSplash label="Logging in..." />
  }

  if (otpUserId) {
    return (
      <AuthCard title="Check your email" subtitle="Enter the 6-digit code we just sent you">
        {otpError && <AuthError message={otpError} onDismiss={() => setOtpError(null)} />}
        <form onSubmit={handleVerifyOtp} className="space-y-4" noValidate>
          <div className="space-y-2">
            <Label htmlFor="otp_code" required>
              Sign-in code
            </Label>
            <Input
              id="otp_code"
              inputMode="numeric"
              placeholder="123456"
              maxLength={6}
              value={otpCode}
              onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ""))}
              className="text-center text-lg tracking-[0.4em]"
              autoFocus
            />
          </div>
          <Button type="submit" className="w-full" disabled={otpLoading || otpCode.trim().length !== 6}>
            {otpLoading && <Loader2 className="h-4 w-4 animate-spin" />}
            Verify &amp; sign in
          </Button>
          <button
            type="button"
            onClick={() => {
              setOtpUserId(null)
              setOtpCode("")
              setOtpError(null)
            }}
            className="w-full cursor-pointer text-center text-xs font-medium text-muted-foreground hover:text-foreground"
          >
            Back to sign in
          </button>
        </form>
      </AuthCard>
    )
  }

  return (
    <AuthCard title="Welcome back" subtitle="Sign in to your FOMEC account">
      {error && <AuthError message={error} onDismiss={() => setError(null)} />}
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <div className="space-y-2">
          <Label htmlFor="username" required>
            Username
          </Label>
          <Input
            id="username"
            placeholder="e.g. kwabena_owusu"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            aria-invalid={Boolean(fieldErrors.username)}
            autoFocus
          />
          {fieldErrors.username && <p className="text-xs text-destructive">{fieldErrors.username}</p>}
        </div>
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="password" required>
              Password
            </Label>
            <Link href="/forgot-password" className="text-xs font-medium text-primary hover:underline">
              Forgot password?
            </Link>
          </div>
          <PasswordInput
            id="password"
            placeholder="Enter your password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            aria-invalid={Boolean(fieldErrors.password)}
          />
          {fieldErrors.password && <p className="text-xs text-destructive">{fieldErrors.password}</p>}
        </div>
        <label className="flex items-center gap-2.5 text-xs text-muted-foreground">
          <Checkbox checked={rememberMe} onCheckedChange={(checked) => setRememberMe(checked)} />
          Remember me
        </label>
        <Button type="submit" className="w-full" disabled={loading}>
          {loading && <Loader2 className="h-4 w-4 animate-spin" />}
          Sign in
        </Button>
      </form>
      <p className="mt-6 text-center text-sm text-muted-foreground">
        Don&apos;t have an account?{" "}
        <Link href="/register" className="font-medium text-primary hover:underline">
          Register
        </Link>
      </p>
    </AuthCard>
  )
}
