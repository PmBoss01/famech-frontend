"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { isAxiosError } from "axios"
import { CheckCircle2, Loader2, Plus, X } from "lucide-react"

import { useAccount } from "@/components/portal/AccountProvider"
import { LocationPicker, type LocationValue } from "@/components/location/LocationPicker"
import { defaultWorkingHours, WorkingHoursEditor } from "@/components/mechanics/WorkingHoursEditor"
import { VerifiedBadge } from "@/components/mechanics/VerifiedBadge"
import { ServiceTypeSelector } from "@/components/owner/ServiceTypeSelector"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { useToast } from "@/components/ui/toast"
import { createProfile, getMyProfile, updateProfile } from "@/lib/mechanics"
import { getStoredProviderType, PROVIDER_LABELS } from "@/lib/provider"
import { cn } from "@/lib/utils"
import type { PayoutNetwork, ServiceCategory, WorkingHours } from "@/lib/types"

const SPECIALTY_SUGGESTIONS: Record<ServiceCategory, string[]> = {
  mechanic: ["Engine repair", "Brakes", "Electrical", "Air conditioning", "Suspension", "Diagnostics"],
  vulcanizer: ["Puncture repair", "Tyre replacement", "Wheel balancing", "Wheel alignment", "Tubeless tyres"],
  towing: ["Flatbed", "Breakdown recovery", "Accident recovery", "Long distance", "Motorbikes"],
}

const PAYOUT_NETWORKS: { value: PayoutNetwork; label: string; logo: string; logoWidth: number }[] = [
  { value: "mtn", label: "MTN MoMo", logo: "/payments/mtn.png", logoWidth: 36 },
  // Vodafone Ghana is now Telecel; the stored value stays "vodafone" (Paystack's VOD).
  { value: "vodafone", label: "Telecel Cash", logo: "/payments/telecel.png", logoWidth: 36 },
  { value: "airteltigo", label: "AirtelTigo Money", logo: "/payments/airteltigo.png", logoWidth: 52 },
]

const MAX_SPECIALTIES = 8

function Section({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) {
  return (
    <div className="border-t pt-7 first:border-t-0 first:pt-0">
      <h2 className="text-sm font-bold">{title}</h2>
      {description && <p className="mt-0.5 text-xs text-muted-foreground">{description}</p>}
      <div className="mt-5 space-y-5">{children}</div>
    </div>
  )
}

function SpecialtiesInput({
  value,
  onChange,
  suggestions,
}: {
  value: string[]
  onChange: (value: string[]) => void
  suggestions: string[]
}) {
  const [draft, setDraft] = useState("")

  function add(raw: string) {
    const item = raw.trim()
    if (!item || value.length >= MAX_SPECIALTIES) return
    if (value.some((v) => v.toLowerCase() === item.toLowerCase())) return
    onChange([...value, item])
    setDraft("")
  }

  const remaining = suggestions.filter((s) => !value.some((v) => v.toLowerCase() === s.toLowerCase()))

  return (
    <div className="space-y-2.5">
      {value.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {value.map((item) => (
            <span
              key={item}
              className="inline-flex items-center gap-1 rounded-full bg-accent px-2.5 py-1 text-xs font-semibold text-accent-foreground"
            >
              {item}
              <button
                type="button"
                aria-label={`Remove ${item}`}
                onClick={() => onChange(value.filter((v) => v !== item))}
                className="cursor-pointer rounded-full hover:bg-primary/15"
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          ))}
        </div>
      )}
      <div className="flex gap-2">
        <Input
          value={draft}
          placeholder="Add a specialty and press Enter"
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault()
              add(draft)
            }
          }}
          disabled={value.length >= MAX_SPECIALTIES}
        />
        <Button type="button" variant="outline" onClick={() => add(draft)} disabled={!draft.trim()}>
          <Plus className="h-4 w-4" />
          Add
        </Button>
      </div>
      {remaining.length > 0 && value.length < MAX_SPECIALTIES && (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] text-muted-foreground">Suggestions:</span>
          {remaining.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => add(item)}
              className="cursor-pointer rounded-full border px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground transition-colors hover:border-primary/50 hover:text-foreground"
            >
              + {item}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

export default function MechanicBusinessProfilePage() {
  const router = useRouter()
  const { setHasBusinessProfile, setProviderCategory } = useAccount()
  const toast = useToast()
  const [exists, setExists] = useState(false)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  const [category, setCategory] = useState<ServiceCategory>(() => getStoredProviderType() ?? "mechanic")
  const [businessName, setBusinessName] = useState("")
  const [bio, setBio] = useState("")
  const [years, setYears] = useState("")
  const [specialties, setSpecialties] = useState<string[]>([])
  const [radius, setRadius] = useState("10")
  const [location, setLocation] = useState<LocationValue>({ latitude: "", longitude: "", landmark: "" })
  const [isVerified, setIsVerified] = useState(false)
  const [workingHours, setWorkingHours] = useState<WorkingHours>(defaultWorkingHours)
  const [useSchedule, setUseSchedule] = useState(false)
  const [payoutNetwork, setPayoutNetwork] = useState<PayoutNetwork | "">("")
  const [payoutNumber, setPayoutNumber] = useState("")
  const [payoutName, setPayoutName] = useState("")
  const [payoutReady, setPayoutReady] = useState(false)
  const [commissionPercent, setCommissionPercent] = useState("10")

  useEffect(() => {
    getMyProfile()
      .then((profile) => {
        setExists(true)
        setCategory(profile.service_category)
        setBusinessName(profile.business_name)
        setBio(profile.bio)
        setYears(profile.years_experience !== null ? String(profile.years_experience) : "")
        setSpecialties(profile.specialties ?? [])
        setRadius(String(profile.service_radius_km))
        setLocation({
          latitude: profile.latitude,
          longitude: profile.longitude,
          landmark: profile.location_landmark,
        })
        setIsVerified(profile.is_verified)
        setPayoutNetwork(profile.payout_network)
        setPayoutNumber(profile.payout_number)
        setPayoutName(profile.payout_account_name)
        setPayoutReady(profile.payout_ready)
        setCommissionPercent(profile.commission_percent)
        setUseSchedule(profile.use_schedule)
        if (Object.keys(profile.working_hours ?? {}).length > 0) setWorkingHours(profile.working_hours)
      })
      .catch((err) => {
        if (!(isAxiosError(err) && err.response?.status === 404)) throw err
      })
      .finally(() => setLoading(false))
  }, [])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()

    if (!businessName.trim()) {
      toast.error("Business name needed", "Enter your business or shop name.")
      return
    }
    if (!location.latitude || !location.longitude) {
      toast.error("Base location needed", "Set your base location so car owners can be matched to you.")
      return
    }
    const radiusKm = Number(radius)
    if (!Number.isFinite(radiusKm) || radiusKm < 1 || radiusKm > 100) {
      toast.error("Check your service radius", "It must be between 1 and 100 km.")
      return
    }

    const payload = {
      ...(exists ? {} : { service_category: category }),
      business_name: businessName.trim(),
      bio,
      specialties,
      years_experience: years === "" ? null : Number(years),
      service_radius_km: radiusKm,
      payout_network: payoutNetwork,
      payout_number: payoutNumber.trim(),
      payout_account_name: payoutName.trim(),
      working_hours: workingHours,
      use_schedule: useSchedule,
      latitude: location.latitude,
      longitude: location.longitude,
      location_landmark: location.landmark,
    }

    setSaving(true)
    try {
      if (exists) {
        const updated = await updateProfile(payload)
        setPayoutReady(updated.payout_ready)
        setSaving(false)
        toast.success("Business profile saved", "Your changes are live.")
        if (payload.payout_number && !updated.payout_ready) {
          toast.info("Payout not confirmed yet", "We couldn't set up in-app payouts with those details — owners can still pay you in cash.")
        }
      } else {
        const created = await createProfile(payload)
        setProviderCategory(created.service_category)
        // Unlocks the rest of the portal straight away (the gate reads this).
        setHasBusinessProfile(true)
        toast.success("Business profile created", "You're ready to receive requests.")
        router.push("/mechanic/dashboard")
      }
    } catch (err) {
      const firstError = isAxiosError(err) && err.response?.data ? Object.values(err.response.data).flat()[0] : null
      toast.error("Couldn't save your profile", typeof firstError === "string" ? firstError : "Please try again.")
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="flex justify-center py-16">
        <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
      </div>
    )
  }

  return (
    <div className="pb-6">
      <form onSubmit={handleSubmit} className="space-y-7 rounded-2xl border bg-card px-7 py-9 sm:px-9 sm:py-10">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold tracking-tight">
              {exists ? "Business profile" : "Set up your business profile"}
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              {exists
                ? "This is what car owners see when you're matched to their request."
                : "Tell car owners who you are and where you work — it takes about two minutes."}
            </p>
          </div>
          {exists && (isVerified ? <VerifiedBadge /> : (
            <span className="rounded-full bg-secondary px-2.5 py-1 text-[11px] font-bold text-secondary-foreground">
              Not verified
            </span>
          ))}
        </div>

        <Section title="Business details" description="The basics car owners see first.">
          <div className="space-y-2">
            <Label>Service type</Label>
            {exists ? (
              <p className="text-sm font-semibold">{PROVIDER_LABELS[category]}</p>
            ) : (
              <ServiceTypeSelector
                value={category}
                onChange={(next) => {
                  setCategory(next)
                  // Show what they picked everywhere (sidebar badge, dashboard)
                  // straight away, not the type chosen at registration.
                  setProviderCategory(next)
                }}
              />
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="business_name">Business / shop name</Label>
            <Input
              id="business_name"
              value={businessName}
              onChange={(e) => setBusinessName(e.target.value)}
              placeholder="e.g. Kofi's Auto Repair"
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="bio">About you</Label>
            <Textarea
              id="bio"
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Tell car owners about your work, tools and what makes you reliable."
              rows={4}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="years">Years of experience</Label>
            <Input
              id="years"
              type="number"
              min={0}
              max={60}
              value={years}
              onChange={(e) => setYears(e.target.value)}
              className="max-w-[160px]"
            />
          </div>

          <div className="space-y-2">
            <Label>Specialties</Label>
            <SpecialtiesInput value={specialties} onChange={setSpecialties} suggestions={SPECIALTY_SUGGESTIONS[category]} />
          </div>
        </Section>

        <Section
          title="Service area"
          description="Where you're based and how far you're willing to travel for a job."
        >
          <LocationPicker value={location} onChange={setLocation} />

          <div className="space-y-2">
            <Label htmlFor="radius">Service radius (km)</Label>
            <Input
              id="radius"
              type="number"
              min={1}
              max={100}
              value={radius}
              onChange={(e) => setRadius(e.target.value)}
              className="max-w-[160px]"
              required
            />
            <p className="text-xs text-muted-foreground">
              You&apos;ll only be matched with requests within this distance of your base location.
            </p>
          </div>
        </Section>

        <Section
          title="Working hours"
          description="Optional — set when you're open and we'll only send you requests then. Times are Ghana time."
        >
          <WorkingHoursEditor
            value={workingHours}
            useSchedule={useSchedule}
            onChange={setWorkingHours}
            onUseScheduleChange={setUseSchedule}
          />
        </Section>

        <Section
          title="Payout details"
          description={`Where you're paid when an owner pays in the app — Mobile Money. FOMEC's ${commissionPercent}% is taken automatically; you receive the rest.`}
        >
          <div className="space-y-2">
            <Label>Mobile Money network</Label>
            <div className="grid gap-2 sm:grid-cols-3">
              {PAYOUT_NETWORKS.map((n) => (
                <button
                  key={n.value}
                  type="button"
                  onClick={() => setPayoutNetwork(n.value)}
                  aria-pressed={payoutNetwork === n.value}
                  className={cn(
                    "flex cursor-pointer items-center gap-3 rounded-xl border px-3 py-2.5 text-left text-sm font-semibold transition-colors",
                    payoutNetwork === n.value ? "border-primary bg-accent/50 ring-1 ring-primary" : "hover:border-primary/40"
                  )}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={n.logo}
                    alt=""
                    width={n.logoWidth}
                    height={36}
                    className="h-9 shrink-0 rounded-md object-cover"
                    style={{ width: n.logoWidth }}
                  />
                  {n.label}
                </button>
              ))}
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="payout_number">Mobile Money number</Label>
              <Input
                id="payout_number"
                type="tel"
                inputMode="numeric"
                maxLength={10}
                placeholder="0241234567"
                value={payoutNumber}
                onChange={(e) => setPayoutNumber(e.target.value.replace(/\D/g, ""))}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="payout_name">Name on the account</Label>
              <Input
                id="payout_name"
                placeholder="As registered with your network"
                value={payoutName}
                onChange={(e) => setPayoutName(e.target.value)}
              />
            </div>
          </div>
          <p
            className={cn(
              "flex items-center gap-1.5 text-xs",
              payoutReady ? "font-semibold text-primary" : "text-muted-foreground"
            )}
          >
            {payoutReady ? (
              <>
                <CheckCircle2 className="h-3.5 w-3.5" /> Ready — owners can pay you in the app.
              </>
            ) : (
              "Not set up yet — until it is, owners can only pay you in cash."
            )}
          </p>
        </Section>

        <div className="border-t pt-6">
          <div className="flex items-center gap-3">
            <Button type="submit" disabled={saving}>
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              {exists ? "Save changes" : "Create business profile"}
            </Button>
          </div>
        </div>
      </form>
    </div>
  )
}
