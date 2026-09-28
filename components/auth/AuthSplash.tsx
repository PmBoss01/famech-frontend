"use client"

import { Logo } from "@/components/brand/Logo"

// Shown for a moment after a successful login/register, before navigating
// on — masks the gap while the destination page loads, the way a native
// app's splash screen does, rather than jumping straight to a blank page.
export function AuthSplash({ label }: { label: string }) {
  return (
    <div
      className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-6"
      style={{ background: "linear-gradient(135deg, #064E3B 0%, #059669 60%, #10B981 100%)" }}
    >
      <div className="relative flex h-36 w-36 items-center justify-center">
        <span className="absolute inset-0 rounded-full bg-white/15" />
        <span className="famech-heartbeat relative flex h-32 w-32 items-center justify-center rounded-full bg-white/10 shadow-lg backdrop-blur-sm">
          <Logo size={76} priority />
        </span>
      </div>
      <p className="text-base font-medium text-white/90">{label}</p>
    </div>
  )
}
