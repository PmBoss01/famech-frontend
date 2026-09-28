"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { useTheme } from "next-themes"
import { Camera, Check, Loader2, LogOut } from "lucide-react"
import { isAxiosError } from "axios"

import { AccountAvatar } from "@/components/portal/AccountAvatar"
import { useAccount } from "@/components/portal/AccountProvider"
import { AvatarPickerModal } from "@/components/portal/AvatarPickerModal"
import { ConfirmModal } from "@/components/portal/ConfirmModal"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { changePassword, logout, updateMe } from "@/lib/auth"
import { cn } from "@/lib/utils"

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

export default function OwnerProfilePage() {
  const router = useRouter()
  const { theme, setTheme } = useTheme()
  const { account, setAccount } = useAccount()

  const [firstName, setFirstName] = useState(account?.first_name ?? "")
  const [lastName, setLastName] = useState(account?.last_name ?? "")
  const [phoneNumber, setPhoneNumber] = useState(account?.phone_number ?? "")
  const [saving, setSaving] = useState(false)
  const [saveMessage, setSaveMessage] = useState<{ type: "success" | "error"; text: string } | null>(null)
  const [avatarPickerOpen, setAvatarPickerOpen] = useState(false)
  const [confirmingLogout, setConfirmingLogout] = useState(false)

  const [currentPassword, setCurrentPassword] = useState("")
  const [newPassword, setNewPassword] = useState("")
  const [passwordSaving, setPasswordSaving] = useState(false)
  const [passwordMessage, setPasswordMessage] = useState<{ type: "success" | "error"; text: string } | null>(null)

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

  async function handleSave() {
    setSaveMessage(null)
    setSaving(true)
    try {
      const updated = await updateMe({ first_name: firstName, last_name: lastName, phone_number: phoneNumber })
      setAccount(updated)
      setSaveMessage({ type: "success", text: "Saved." })
    } catch (err) {
      if (isAxiosError(err) && err.response?.data) {
        const firstError = Object.values(err.response.data).flat()[0]
        setSaveMessage({ type: "error", text: typeof firstError === "string" ? firstError : "Couldn't save your changes." })
      } else {
        setSaveMessage({ type: "error", text: "Couldn't save your changes." })
      }
    } finally {
      setSaving(false)
    }
  }

  async function handleChangePassword() {
    setPasswordMessage(null)
    if (newPassword.length < 8) {
      setPasswordMessage({ type: "error", text: "New password must be at least 8 characters." })
      return
    }
    setPasswordSaving(true)
    try {
      await changePassword(currentPassword, newPassword)
      setCurrentPassword("")
      setNewPassword("")
      setPasswordMessage({ type: "success", text: "Password changed." })
    } catch (err) {
      if (isAxiosError(err) && err.response?.data) {
        const firstError = Object.values(err.response.data).flat()[0]
        setPasswordMessage({ type: "error", text: typeof firstError === "string" ? firstError : "Couldn't change your password." })
      } else {
        setPasswordMessage({ type: "error", text: "Couldn't change your password." })
      }
    } finally {
      setPasswordSaving(false)
    }
  }

  async function handleNotificationsToggle(checked: boolean) {
    if (!account) return
    setAccount({ ...account, notifications_enabled: checked })
    await updateMe({ notifications_enabled: checked })
  }

  async function handleLocationToggle(checked: boolean) {
    if (!account) return
    setAccount({ ...account, location_enabled: checked })
    await updateMe({ location_enabled: checked })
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
    <div className="mx-auto max-w-2xl space-y-6 px-5 py-6 sm:px-8">
      <h1 className="text-2xl font-bold tracking-tight">Profile &amp; settings</h1>

      {/* Avatar + identity */}
      <div className="rounded-2xl border bg-card p-7 sm:p-8">
        <div className="flex items-center gap-4">
          <button onClick={() => setAvatarPickerOpen(true)} className="relative">
            <AccountAvatar account={account} size={72} />
            <span className="absolute -bottom-1 -right-1 flex h-7 w-7 items-center justify-center rounded-full border-2 border-card bg-primary text-primary-foreground">
              <Camera className="h-3.5 w-3.5" />
            </span>
          </button>
          <div>
            <p className="text-base font-bold">{account.username}</p>
            <p className="text-sm text-muted-foreground">{account.email}</p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Joined {JOINED_FORMATTER.format(new Date(account.date_joined))}
            </p>
            <button
              onClick={() => setAvatarPickerOpen(true)}
              className="mt-1 text-xs font-semibold text-primary hover:underline"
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
            {saveMessage && (
              <p className={cn("text-xs font-medium", saveMessage.type === "success" ? "text-primary" : "text-destructive")}>
                {saveMessage.text}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Password */}
      <div className="rounded-2xl border bg-card p-7 sm:p-8">
        <h2 className="text-sm font-bold">Password</h2>
        <p className="mt-0.5 text-xs text-muted-foreground">Change the password you use to sign in.</p>
        <div className="mt-4 space-y-4">
          <div className="space-y-2">
            <Label htmlFor="current_password">Current password</Label>
            <Input
              id="current_password"
              type="password"
              placeholder="••••••••"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="new_password">New password</Label>
            <Input
              id="new_password"
              type="password"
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
            {passwordMessage && (
              <p className={cn("text-xs font-medium", passwordMessage.type === "success" ? "text-primary" : "text-destructive")}>
                {passwordMessage.text}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Appearance */}
      <div className="rounded-2xl border bg-card p-7 sm:p-8">
        <h2 className="text-sm font-bold">Appearance</h2>
        <p className="mt-0.5 text-xs text-muted-foreground">Choose how FOMEC looks on this device.</p>
        <div className="mt-4 grid grid-cols-3 gap-3">
          {THEME_PREVIEWS.map((option) => (
            <ThemePreviewCard key={option.value} option={option} active={theme === option.value} onSelect={() => setTheme(option.value)} />
          ))}
        </div>
      </div>

      {/* Notifications */}
      <div className="flex items-center justify-between rounded-2xl border bg-card p-7 sm:p-8">
        <div>
          <h2 className="text-sm font-bold">Notifications</h2>
          <p className="mt-0.5 text-xs text-muted-foreground">Get notified when a provider responds to your request.</p>
        </div>
        <Switch checked={account.notifications_enabled} onCheckedChange={handleNotificationsToggle} />
      </div>

      {/* Location */}
      <div className="flex items-center justify-between rounded-2xl border bg-card p-7 sm:p-8">
        <div>
          <h2 className="text-sm font-bold">Location</h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {account.location_enabled
              ? "FOMEC can use your location to show nearby providers and match your requests."
              : "Location is off — you'll need to enter your location manually when reporting an issue."}
          </p>
        </div>
        <Switch checked={account.location_enabled} onCheckedChange={handleLocationToggle} />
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
