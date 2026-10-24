"use client"

import Link from "next/link"
import { Briefcase, ChevronRight, ShieldCheck, Star } from "lucide-react"

import { AccountSettings } from "@/components/portal/AccountSettings"

export default function MechanicProfilePage() {
  return (
    <div className="space-y-6 pb-6">
      <h1 className="text-2xl font-bold tracking-tight">Profile &amp; settings</h1>
      <div className="grid gap-3 sm:grid-cols-3 lg:hidden">
        {[
          { href: "/mechanic/business", label: "Business profile", icon: Briefcase },
          { href: "/mechanic/reviews", label: "Reviews", icon: Star },
          { href: "/mechanic/verification", label: "Verification", icon: ShieldCheck },
        ].map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="flex items-center gap-3 rounded-2xl border bg-card px-4 py-3.5 text-sm font-semibold transition-colors hover:border-primary/40"
          >
            <item.icon className="h-4 w-4 text-primary" />
            {item.label}
            <ChevronRight className="ml-auto h-4 w-4 text-muted-foreground" />
          </Link>
        ))}
      </div>

      <AccountSettings role="mechanic" />
    </div>
  )
}
