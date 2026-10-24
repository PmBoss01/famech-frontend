"use client"

import { useMemo, useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { Car, Check, Loader2, X } from "lucide-react"
import { isAxiosError } from "axios"

import { AuthCard } from "@/components/auth/AuthCard"
import { AuthError } from "@/components/auth/AuthError"
import { AuthSplash } from "@/components/auth/AuthSplash"
import { ServiceCategoryIcon } from "@/components/icons/ServiceCategoryIcon"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { PasswordInput } from "@/components/ui/password-input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { register } from "@/lib/auth"
import { cn } from "@/lib/utils"
import type { Role } from "@/lib/types"

// Only "owner" is a distinct backend role today — mechanic/vulcanizer/towing
// all register as the existing "mechanic" role until the backend grows
// dedicated provider types, so that mapping stays local to this page rather
// than expanding the shared Role type with categories the API doesn't
// understand yet.
const SERVICE_TYPES = [
  { value: "owner", label: "Car owner", description: "I need roadside help", role: "owner" as Role },
  { value: "mechanic", label: "Mechanic", description: "I repair cars on-site", role: "mechanic" as Role },
  { value: "vulcanizer", label: "Vulcanizer", description: "I handle tyres", role: "mechanic" as Role },
  { value: "towing", label: "Towing", description: "I recover vehicles", role: "mechanic" as Role },
] as const

type ServiceType = (typeof SERVICE_TYPES)[number]["value"]

function ServiceTypeIcon({ value, className }: { value: ServiceType; className?: string }) {
  if (value === "owner") return <Car className={className} />
  return <ServiceCategoryIcon category={value} className={className} />
}

const PASSWORD_RULES: { key: string; label: string; test: (p: string) => boolean }[] = [
  { key: "length", label: "At least 8 characters", test: (p) => p.length >= 8 },
  { key: "upper", label: "One uppercase letter", test: (p) => /[A-Z]/.test(p) },
  { key: "lower", label: "One lowercase letter", test: (p) => /[a-z]/.test(p) },
  { key: "number", label: "One number", test: (p) => /[0-9]/.test(p) },
  { key: "symbol", label: "One symbol", test: (p) => /[^A-Za-z0-9]/.test(p) },
]

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export default function RegisterPage() {
  const router = useRouter()
  // "" (not null/undefined) means nothing picked yet — Base UI's Select
  // decides controlled-vs-uncontrolled from whether `value` is undefined on
  // the very first render, so switching from undefined to a real value
  // later (as null would force) trips its controlled/uncontrolled warning.
  const [serviceType, setServiceType] = useState<ServiceType | "">("")
  const [firstName, setFirstName] = useState("")
  const [lastName, setLastName] = useState("")
  const [username, setUsername] = useState("")
  const [email, setEmail] = useState("")
  const [phoneNumber, setPhoneNumber] = useState("")
  const [password, setPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [agreedToTerms, setAgreedToTerms] = useState(false)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [showSplash, setShowSplash] = useState(false)

  const selected = serviceType ? SERVICE_TYPES.find((s) => s.value === serviceType)! : null
  const isProvider = selected !== null && selected.value !== "owner"
  const passwordChecks = useMemo(
    () => PASSWORD_RULES.map((rule) => ({ ...rule, passed: rule.test(password) })),
    [password]
  )

  function validate(): Record<string, string> {
    const errors: Record<string, string> = {}
    if (!selected) errors.serviceType = "Please select who you are."
    if (!firstName.trim()) errors.firstName = "First name is required."
    if (!lastName.trim()) errors.lastName = "Last name is required."
    if (!username.trim()) errors.username = "Username is required."
    if (!email.trim()) errors.email = "Email is required."
    else if (!EMAIL_PATTERN.test(email)) errors.email = "Enter a valid email address."
    if (!phoneNumber.trim()) errors.phoneNumber = "Phone number is required."
    else if (!/^\d{10}$/.test(phoneNumber)) errors.phoneNumber = "Enter a valid 10-digit Ghana number."
    if (!password) errors.password = "Password is required."
    else if (!passwordChecks.every((rule) => rule.passed)) errors.password = "Password doesn't meet all requirements below."
    if (!confirmPassword) errors.confirmPassword = "Please confirm your password."
    else if (confirmPassword !== password) errors.confirmPassword = "Passwords do not match."
    if (!agreedToTerms) errors.terms = "You must agree to the Terms and Conditions to continue."
    return errors
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    const errors = validate()
    setFieldErrors(errors)
    if (Object.keys(errors).length > 0) return

    setLoading(true)
    try {
      await register(
        {
          username,
          email,
          phone_number: phoneNumber,
          password,
          role: selected!.role,
          first_name: firstName,
          last_name: lastName,
        },
        selected!.value === "owner" ? undefined : selected!.value
      )
      setShowSplash(true)
      setTimeout(() => router.push("/dashboard"), 2400)
    } catch (err) {
      if (isAxiosError(err) && err.response?.data) {
        const firstError = Object.values(err.response.data).flat()[0]
        setError(typeof firstError === "string" ? firstError : "Could not create account.")
      } else {
        setError("Could not create account.")
      }
      setLoading(false)
    }
  }

  if (showSplash) {
    return <AuthSplash label="Setting up your account..." />
  }

  return (
    <AuthCard
      title="Create your account"
      subtitle="Join FOMEC as a car owner, mechanic, vulcanizer, or towing operator"
      wide
    >
      {error && <AuthError message={error} onDismiss={() => setError(null)} />}
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <div className="space-y-2">
          <Label required>I am a</Label>
          <Select value={serviceType} onValueChange={(v) => setServiceType(v as ServiceType)}>
            <SelectTrigger className="h-10 w-full" aria-invalid={Boolean(fieldErrors.serviceType)}>
              <span className="flex items-center gap-2">
                {selected && (
                  <span
                    className="flex h-6 w-6 items-center justify-center rounded-md text-white"
                    style={{ background: "linear-gradient(135deg, #059669, #34D399)" }}
                  >
                    <ServiceTypeIcon value={selected.value} className="h-3.5 w-3.5" />
                  </span>
                )}
                <SelectValue placeholder="Select who you are" />
              </span>
            </SelectTrigger>
            <SelectContent>
              {SERVICE_TYPES.map((type) => (
                <SelectItem key={type.value} value={type.value}>
                  <ServiceTypeIcon value={type.value} className="h-4 w-4 text-muted-foreground" />
                  <span>
                    <span className="block">{type.label}</span>
                  </span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {selected && <p className="text-xs text-muted-foreground">{selected.description}</p>}
          {fieldErrors.serviceType && <p className="text-xs text-destructive">{fieldErrors.serviceType}</p>}
        </div>

        {isProvider && (
          <p className="rounded-xl bg-accent/50 px-3.5 py-2.5 text-xs leading-relaxed text-accent-foreground">
            {selected.label} accounts are onboarded as service providers for now — you&apos;ll set up your specific
            service details after signing up.
          </p>
        )}

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-2">
            <Label htmlFor="first_name" required>
              First name
            </Label>
            <Input
              id="first_name"
              placeholder="Kwabena"
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              aria-invalid={Boolean(fieldErrors.firstName)}
            />
            {fieldErrors.firstName && <p className="text-xs text-destructive">{fieldErrors.firstName}</p>}
          </div>
          <div className="space-y-2">
            <Label htmlFor="last_name" required>
              Last name
            </Label>
            <Input
              id="last_name"
              placeholder="Owusu"
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              aria-invalid={Boolean(fieldErrors.lastName)}
            />
            {fieldErrors.lastName && <p className="text-xs text-destructive">{fieldErrors.lastName}</p>}
          </div>
        </div>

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
          <Label htmlFor="email" required>
            Email
          </Label>
          <Input
            id="email"
            type="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            aria-invalid={Boolean(fieldErrors.email)}
          />
          {fieldErrors.email && <p className="text-xs text-destructive">{fieldErrors.email}</p>}
        </div>

        <div className="space-y-2">
          <Label htmlFor="phone_number" required>
            Phone number
          </Label>
          <Input
            id="phone_number"
            type="tel"
            inputMode="numeric"
            placeholder="0241234567"
            value={phoneNumber}
            onChange={(e) => setPhoneNumber(e.target.value.replace(/\D/g, "").slice(0, 10))}
            aria-invalid={Boolean(fieldErrors.phoneNumber)}
          />
          {fieldErrors.phoneNumber && <p className="text-xs text-destructive">{fieldErrors.phoneNumber}</p>}
        </div>

        <div className="space-y-2">
          <Label htmlFor="password" required>
            Password
          </Label>
          <PasswordInput
            id="password"
            placeholder="Create a strong password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            aria-invalid={Boolean(fieldErrors.password)}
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
            Confirm password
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

        <div className="space-y-1.5">
          <label className="flex items-start gap-2.5 text-xs leading-relaxed text-muted-foreground">
            <Checkbox
              checked={agreedToTerms}
              onCheckedChange={(checked) => setAgreedToTerms(checked)}
              aria-invalid={Boolean(fieldErrors.terms)}
              className="mt-0.5"
            />
            <span>
              I agree to FOMEC&apos;s{" "}
              <Link
                href={`/terms#${isProvider ? "provider" : "owner"}`}
                target="_blank"
                className="font-medium text-primary hover:underline"
              >
                Terms and Conditions
              </Link>{" "}
              for {isProvider ? "service providers" : "car owners"}.
            </span>
          </label>
          {fieldErrors.terms && <p className="pl-7 text-xs text-destructive">{fieldErrors.terms}</p>}
        </div>

        <Button type="submit" className="w-full" disabled={loading || !agreedToTerms}>
          {loading && <Loader2 className="h-4 w-4 animate-spin" />}
          Create account
        </Button>
      </form>
      <p className="mt-6 text-center text-sm text-muted-foreground">
        Already have an account?{" "}
        <Link href="/login" className="font-medium text-primary hover:underline">
          Sign in
        </Link>
      </p>
    </AuthCard>
  )
}
