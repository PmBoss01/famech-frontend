"use client"

import { AccountSettings } from "@/components/portal/AccountSettings"

export default function OwnerProfilePage() {
  return (
    <div className="mx-auto max-w-3xl space-y-6 px-5 py-6 sm:px-8">
      <h1 className="text-2xl font-bold tracking-tight">Profile &amp; settings</h1>
      <AccountSettings role="owner" />
    </div>
  )
}
