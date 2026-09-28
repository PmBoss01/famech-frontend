"use client"

import { useEffect, useState } from "react"
import dynamic from "next/dynamic"
import { useRouter } from "next/navigation"
import { AlertTriangle, Clock, MapPinned, Search, ShieldX } from "lucide-react"

import { LocationConsentBanner } from "@/components/owner/LocationConsentBanner"
import { ReportIssueButton } from "@/components/owner/ReportIssueButton"
import { ServiceTypeSelector } from "@/components/owner/ServiceTypeSelector"
import { me } from "@/lib/auth"
import type { OwnerVerificationStatus, ServiceCategory, User } from "@/lib/types"

// Leaflet touches `window` at module-load time, which crashes server-side
// rendering — load it client-only, same pattern as the marketing map.
const OwnerMap = dynamic(() => import("@/components/owner/OwnerMap").then((m) => m.OwnerMap), {
  ssr: false,
  loading: () => <div className="h-[70vh] min-h-[420px] w-full animate-pulse bg-secondary" />,
})

// Full-bleed strip, styled as an actual warning (amber/red, not the brand
// green — green reads as "all good", the opposite of "you need to act") with
// a subtle attention pulse so it doesn't just blend into the page.
function VerificationBanner({ status }: { status: OwnerVerificationStatus }) {
  const router = useRouter()

  if (status === "approved") return null

  const copy: Record<
    Exclude<OwnerVerificationStatus, "approved">,
    { icon: typeof AlertTriangle; title: string; body: string; tone: "amber" | "red"; cta: string | null }
  > = {
    unverified: {
      icon: AlertTriangle,
      title: "Action needed: verify your identity",
      body: "You can't request help until this is done — it only takes a minute.",
      tone: "amber",
      cta: "Verify now",
    },
    pending: {
      icon: Clock,
      title: "Verification in progress",
      body: "We've got your documents and someone's reviewing them. Check back soon.",
      tone: "amber",
      cta: null,
    },
    rejected: {
      icon: ShieldX,
      title: "Action needed: verification was rejected",
      body: "Something wasn't right with your last submission — please re-upload your documents.",
      tone: "red",
      cta: "Fix now",
    },
  }
  const { icon: Icon, title, body, tone, cta } = copy[status]
  const toneClasses =
    tone === "red"
      ? "border-destructive/30 bg-destructive/10 text-destructive"
      : "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-400"

  return (
    <div className={`flex w-full items-center gap-3 border-y px-6 py-3 ${toneClasses}`}>
      <span
        className={`famech-warning-pulse flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${tone === "red" ? "bg-destructive/15" : "bg-amber-500/20"}`}
      >
        <Icon className="h-4.5 w-4.5" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-bold">{title}</p>
        <p className="truncate text-xs opacity-90">{body}</p>
      </div>
      {cta && (
        <button
          onClick={() => router.push("/owner/verification")}
          className={`shrink-0 cursor-pointer rounded-lg px-3 py-1.5 text-xs font-bold text-white ${
            tone === "red" ? "bg-destructive hover:bg-destructive/90" : "bg-amber-600 hover:bg-amber-700"
          }`}
        >
          {cta}
        </button>
      )}
    </div>
  )
}

export default function OwnerDashboardPage() {
  const [account, setAccount] = useState<User | null>(null)
  const [category, setCategory] = useState<ServiceCategory>("mechanic")
  const [location, setLocation] = useState<{ lat: number; lon: number } | null>(null)

  useEffect(() => {
    me().then(setAccount)
  }, [])

  return (
    <div>
      {account && <VerificationBanner status={account.verification_status} />}

      <div className="space-y-3 px-6 pt-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <ServiceTypeSelector value={category} onChange={setCategory} />
          <ReportIssueButton category={category} />
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <div className="flex-1">
            {account?.location_enabled ? (
              <LocationConsentBanner onLocationResolved={(lat, lon) => setLocation({ lat, lon })} />
            ) : (
              <div className="flex items-center gap-2.5 rounded-xl border px-3 py-2">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-secondary text-secondary-foreground">
                  <MapPinned className="h-3.5 w-3.5" />
                </span>
                <p className="truncate text-xs font-semibold text-muted-foreground">
                  Location is off — turn it on in Profile &amp; settings.
                </p>
              </div>
            )}
          </div>
          <div className="flex items-center gap-2 rounded-xl border px-3 py-2 text-xs text-muted-foreground opacity-70">
            <Search className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">Search by name — coming soon</span>
          </div>
        </div>
      </div>

      {/* Full-bleed — spans the entire main content width, edge to edge. */}
      <div className="mt-5">
        <OwnerMap serviceCategory={category} location={location} />
      </div>

      <div className="px-6 py-6">
        <div className="flex items-start gap-3 rounded-2xl border border-dashed p-4">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent text-accent-foreground">
            <MapPinned className="h-4.5 w-4.5" />
          </span>
          <div>
            <p className="text-sm font-semibold">Live tracking — coming soon</p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Once a provider accepts your request, you&apos;ll be able to track their location here in real time
              as they make their way to you.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
