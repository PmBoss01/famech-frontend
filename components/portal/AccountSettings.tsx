"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { useTheme } from "next-themes"
import { Calendar, Camera, Check, Loader2, LogOut, Mail, Maximize2 } from "lucide-react"
import { isAxiosError } from "axios"

import { AvailabilityToggle } from "@/components/mechanics/AvailabilityToggle"
import { AccountAvatar } from "@/components/portal/AccountAvatar"
import { useAccount } from "@/components/portal/AccountProvider"
import { AvatarPickerModal } from "@/components/portal/AvatarPickerModal"
import { ConfirmModal } from "@/components/portal/ConfirmModal"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Modal } from "@/components/ui/modal"
import { PasswordInput } from "@/components/ui/password-input"
import { Switch } from "@/components/ui/switch"
import { useToast } from "@/components/ui/toast"
import { changePassword, logout, updateMe } from "@/lib/auth"
import { getMyProfile } from "@/lib/mechanics"
import { cn } from "@/lib/utils"
import type { MechanicProfile, Role } from "@/lib/types"

const JOINED_FORMATTER = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric" })

const THEME_PREVIEWS = [
  {
    value: "light" as const,
    label: "Light",
    bg: "#FFFFFF",
    sidebar: "#F1F1F0",
    bar: "#059669",
  },
  {
    value: "dark" as const,
    label: "Dark",
    bg: "#17140F",
    sidebar: "#211D17",
    bar: "#34D399",
  },
  {
    value: "system" as const,
    label: "System",
    bg: "split",
    sidebar: "split",
    bar: "#059669",
  },
]

function ThemePreviewCard({
  option,
  active,
  onSelect,
}: {
  option: (typeof THEME_PREVIEWS)[number]
  active: boolean
  onSelect: () => void
}) {
  return (
    <button
      onClick={onSelect}
      className={cn(
        "overflow-hidden rounded-xl border-2 text-left transition-colors",
        active ? "border-primary" : "border-transparent hover:border-primary/30"
      )}
    >
      <div className="relative h-20 w-full overflow-hidden border-b" style={{ background: "#F1F1F0" }}>
        {option.bg === "split" ? (
          <>
            <div className="absolute inset-y-0 left-0 w-1/2" style={{ background: "#FFFFFF" }}>
              <div className="absolute inset-y-0 left-0 w-1/3" style={{ background: "#F1F1F0" }} />
            </div>
            <div className="absolute inset-y-0 right-0 w-1/2" style={{ background: "#17140F" }}>
              <div className="absolute inset-y-0 left-0 w-1/3" style={{ background: "#211D17" }} />
            </div>
          </>
        ) : (
          <>
            <div className="absolute inset-y-0 left-0 w-1/3" style={{ background: option.sidebar }} />
            <div className="absolute inset-0" style={{ background: option.bg }}>
              <div className="absolute left-[38%] right-3 top-3 h-1.5 rounded-full opacity-70" style={{ background: option.bar }} />
              <div
                className="absolute left-[38%] top-7 h-1.5 w-1/3 rounded-full opacity-30"
                style={{ background: option.value === "dark" ? "#FFFFFF" : "#000000" }}
              />
              <div
                className="absolute left-[38%] top-10 h-1.5 w-1/4 rounded-full opacity-20"
                style={{ background: option.value === "dark" ? "#FFFFFF" : "#000000" }}
              />
            </div>
          </>
        )}
      </div>
      <div className="flex items-center justify-between px-3 py-2">
        <span className="text-xs font-semibold">{option.label}</span>
        {active && <Check className="h-3.5 w-3.5 text-primary" />}
      </div>
    </button>
  )
}

// Providers switch their availability here (not on the dashboard). Needs the
// business profile to exist, since that's where the flag lives.
function ProviderAvailability() {
  const [profile, setProfile] = useState<MechanicProfile | null | undefined>(undefined)

  useEffect(() => {
    getMyProfile()
      .then(setProfile)
      .catch(() => setProfile(null))
  }, [])

  if (profile === undefined) return null
  if (profile === null) {
    return (
      <div className="rounded-2xl border border-dashed bg-card px-7 py-6 text-sm text-muted-foreground sm:px-9">
        Set up your business profile to start receiving jobs — then you can switch your availability on here.
      </div>
    )
  }
  return (
    <AvailabilityToggle
      isAvailable={profile.is_available}
      onChange={(isAvailable) => setProfile({ ...profile, is_available: isAvailable })}
    />
  )
}

export function AccountSettings({ role }: { role: Role }) {
  const router = useRouter()
  const { theme, setTheme } = useTheme()
  const { account, setAccount } = useAccount()
  const toast = useToast()

  const [firstName, setFirstName] = useState(account?.first_name ?? "")
  const [lastName, setLastName] = useState(account?.last_name ?? "")
  const [phoneNumber, setPhoneNumber] = useState(account?.phone_number ?? "")
  const [saving, setSaving] = useState(false)
  const [avatarPickerOpen, setAvatarPickerOpen] = useState(false)
  const [avatarLightboxOpen, setAvatarLightboxOpen] = useState(false)
  const [confirmingLogout, setConfirmingLogout] = useState(false)
  const [locationRequesting, setLocationRequesting] = useState(false)

  const [currentPassword, setCurrentPassword] = useState("")
  const [newPassword, setNewPassword] = useState("")
  const [passwordSaving, setPasswordSaving] = useState(false)

  // Fields are seeded from `account` above via useState's initializer, which
  // only runs once — if the provider's account arrives/changes after mount
  // (e.g. on first load), sync the fields once it's available.
  const [seeded, setSeeded] = useState(false)
  if (account && !seeded) {
    setFirstName(account.first_name)
    setLastName(account.last_name)
    setPhoneNumber(account.phone_number)
    setSeeded(true)
  }

  function errorText(err: unknown, fallback: string) {
    if (isAxiosError(err) && err.response?.data) {
      const firstError = Object.values(err.response.data).flat()[0]
      if (typeof firstError === "string") return firstError
    }
    return fallback
  }

  async function handleSave() {
    setSaving(true)
    try {
      const updated = await updateMe({ first_name: firstName, last_name: lastName, phone_number: phoneNumber })
      setAccount(updated)
      toast.success("Profile saved", "Your details have been updated.")
    } catch (err) {
      toast.error("Couldn't save your changes", errorText(err, "Please try again."))
    } finally {
      setSaving(false)
    }
  }

  async function handleChangePassword() {
    if (newPassword.length < 8) {
      toast.error("Password too short", "Your new password must be at least 8 characters.")
      return
    }
    setPasswordSaving(true)
    try {
      await changePassword(currentPassword, newPassword)
      setCurrentPassword("")
      setNewPassword("")
      toast.success("Password changed", "Use your new password next time you sign in.")
    } catch (err) {
      toast.error("Couldn't change your password", errorText(err, "Check your current password and try again."))
    } finally {
      setPasswordSaving(false)
    }
  }

  async function saveToggle(
    patch: Parameters<typeof updateMe>[0],
    optimistic: Partial<NonNullable<typeof account>>,
    message: [string, string]
  ) {
    if (!account) return
    const before = account
    setAccount({ ...account, ...optimistic })
    try {
      await updateMe(patch)
      toast.success(message[0], message[1])
    } catch {
      setAccount(before)
      toast.error("Couldn't update that setting", "Please try again.")
    }
  }

  function handleNotificationsToggle(checked: boolean) {
    saveToggle(
      { notifications_enabled: checked },
      { notifications_enabled: checked },
      checked
        ? ["Notifications on", "You'll be told when something needs your attention."]
        : ["Notifications off", "You won't get alerts or sounds any more."]
    )
  }

  async function handleLocationToggle(checked: boolean) {
    if (!account) return
    if (!checked) {
      saveToggle({ location_enabled: false }, { location_enabled: false }, ["Location off", "FOMEC won't use your location."])
      return
    }
    // Turning it on here is the same "explicit ask" as the dashboard's own
    // "Turn on" button — it's what actually triggers the browser's native
    // permission prompt (which requires a user gesture), and only persists
    // as enabled once that's genuinely granted, not just clicked.
    setLocationRequesting(true)
    navigator.geolocation.getCurrentPosition(
      async () => {
        try {
          setAccount(await updateMe({ location_enabled: true }))
          toast.success("Location on", "FOMEC can now use your location.")
        } catch {
          toast.error("Couldn't turn location on", "Please try again.")
        }
        setLocationRequesting(false)
      },
      () => {
        toast.error("Location blocked", "Allow location for this site in your browser settings, then try again.")
        setLocationRequesting(false)
      }
    )
  }

  function handleTwoFactorToggle(checked: boolean) {
    saveToggle(
      { two_factor_enabled: checked },
      { two_factor_enabled: checked },
      checked
        ? ["Two-factor authentication on", "We'll email you a code at every sign-in."]
        : ["Two-factor authentication off", "Sign-in no longer needs an emailed code."]
    )
  }

  function handleLogout() {
    logout()
    router.push("/login")
  }

  if (!account) {
    return (
      <div className="flex justify-center py-16">
        <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {role === "mechanic" && <ProviderAvailability />}

      {/* Avatar + identity */}
      <div className="rounded-2xl border bg-card px-7 py-9 sm:px-9 sm:py-10">
        <div className="flex items-center gap-4">
          <div className="group relative">
            <button
              onClick={() => setAvatarLightboxOpen(true)}
              aria-label="View profile photo"
              className="block cursor-pointer overflow-hidden rounded-full"
            >
              <AccountAvatar account={account} size={72} />
              <span className="absolute inset-0 flex items-center justify-center rounded-full bg-black/0 text-white opacity-0 transition-all group-hover:bg-black/35 group-hover:opacity-100">
                <Maximize2 className="h-5 w-5" />
              </span>
            </button>
            <button
              onClick={() => setAvatarPickerOpen(true)}
              aria-label="Change profile photo"
              className="absolute -bottom-1 -right-1 flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border-2 border-card bg-primary text-primary-foreground hover:bg-primary/90"
            >
              <Camera className="h-3.5 w-3.5" />
            </button>
          </div>
          <div>
            <p className="text-base font-bold">{account.username}</p>
            <p className="mt-0.5 flex items-center gap-1.5 text-sm text-muted-foreground">
              <Mail className="h-3.5 w-3.5 shrink-0" />
              {account.email}
            </p>
            <p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">
              <Calendar className="h-3.5 w-3.5 shrink-0" />
              Joined {JOINED_FORMATTER.format(new Date(account.date_joined))}
            </p>
            <button
              onClick={() => setAvatarPickerOpen(true)}
              className="mt-1 cursor-pointer text-xs font-semibold text-primary hover:underline"
            >
              Change photo
            </button>
          </div>
        </div>

        <div className="mt-6 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor="first_name">First name</Label>
              <Input id="first_name" value={firstName} onChange={(e) => setFirstName(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="last_name">Last name</Label>
              <Input id="last_name" value={lastName} onChange={(e) => setLastName(e.target.value)} />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="phone">Phone number</Label>
            <Input id="phone" type="tel" value={phoneNumber} onChange={(e) => setPhoneNumber(e.target.value)} />
          </div>
          <div className="flex items-center gap-3">
            <Button onClick={handleSave} disabled={saving}>
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              Save changes
            </Button>
          </div>
        </div>
      </div>

      {/* Password */}
      <div className="rounded-2xl border bg-card px-7 py-9 sm:px-9 sm:py-10">
        <h2 className="text-sm font-bold">Password</h2>
        <p className="mt-0.5 text-xs text-muted-foreground">Change the password you use to sign in.</p>
        <div className="mt-4 space-y-4">
          <div className="space-y-2">
            <Label htmlFor="current_password">Current password</Label>
            <PasswordInput
              id="current_password"
              placeholder="••••••••"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="new_password">New password</Label>
            <PasswordInput
              id="new_password"
              placeholder="••••••••"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
            />
          </div>
          <div className="flex items-center gap-3">
            <Button onClick={handleChangePassword} disabled={passwordSaving || !currentPassword || !newPassword}>
              {passwordSaving && <Loader2 className="h-4 w-4 animate-spin" />}
              Change password
            </Button>
          </div>
        </div>
      </div>

      {/* Appearance */}
      <div className="rounded-2xl border bg-card px-7 py-9 sm:px-9 sm:py-10">
        <h2 className="text-sm font-bold">Appearance</h2>
        <p className="mt-0.5 text-xs text-muted-foreground">Choose how FOMEC looks on this device.</p>
        <div className="mt-4 grid grid-cols-3 gap-3">
          {THEME_PREVIEWS.map((option) => (
            <ThemePreviewCard key={option.value} option={option} active={theme === option.value} onSelect={() => setTheme(option.value)} />
          ))}
        </div>
      </div>

      {/* Notifications */}
      <div className="flex items-center justify-between rounded-2xl border bg-card px-7 py-9 sm:px-9 sm:py-10">
        <div>
          <h2 className="text-sm font-bold">Notifications</h2>
          <p className="mt-0.5 text-xs text-muted-foreground">{role === "owner" ? "Get notified when a provider responds to your request." : "Get notified when a new request comes in near you."}</p>
        </div>
        <Switch checked={account.notifications_enabled} onCheckedChange={handleNotificationsToggle} />
      </div>

      {/* Location */}
      <div className="flex items-center justify-between rounded-2xl border bg-card px-7 py-9 sm:px-9 sm:py-10">
        <div>
          <h2 className="text-sm font-bold">Location</h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {account.location_enabled
              ? role === "owner"
                ? "FOMEC can use your location to show nearby providers and match your requests."
                : "FOMEC can use your location to show your position on the map and match you with nearby requests."
              : role === "owner"
                ? "Location is off — you'll need to enter your location manually when reporting an issue."
                : "Location is off — your map will use your saved business location instead."}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {locationRequesting && <Loader2 className="h-3.5 w-3.5 animate-spin text-muted-foreground" />}
          <Switch checked={account.location_enabled} onCheckedChange={handleLocationToggle} disabled={locationRequesting} />
        </div>
      </div>

      {/* Two-factor authentication */}
      <div className="flex items-center justify-between rounded-2xl border bg-card px-7 py-9 sm:px-9 sm:py-10">
        <div>
          <h2 className="text-sm font-bold">Two-factor authentication</h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {account.two_factor_enabled
              ? "On — we'll email you a code to enter each time you sign in."
              : "Add an extra layer of security: a code emailed to you at every sign-in."}
          </p>
        </div>
        <Switch checked={account.two_factor_enabled} onCheckedChange={handleTwoFactorToggle} />
      </div>

      <Button
        variant="outline"
        className="w-full hover:border-destructive/40 hover:bg-destructive/5 hover:text-destructive"
        onClick={() => setConfirmingLogout(true)}
      >
        <LogOut className="h-4 w-4" />
        Log out
      </Button>

      <AvatarPickerModal open={avatarPickerOpen} onClose={() => setAvatarPickerOpen(false)} onUpdated={setAccount} />

      <Modal open={avatarLightboxOpen} onClose={() => setAvatarLightboxOpen(false)} title="Profile photo">
        <div className="flex justify-center py-4">
          <AccountAvatar account={account} size={240} />
        </div>
      </Modal>

      <ConfirmModal
        open={confirmingLogout}
        onClose={() => setConfirmingLogout(false)}
        onConfirm={handleLogout}
        title="Log out?"
        body="You'll need to sign in again to access your account."
        confirmLabel="Log out"
      />
    </div>
  )
}
