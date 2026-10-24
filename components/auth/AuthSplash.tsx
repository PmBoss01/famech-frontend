"use client"

import { Logo } from "@/components/brand/Logo"

// Shown for a moment after a successful login/register, before navigating
// on — masks the gap while the destination page loads, the way a native
// app's splash screen does, rather than jumping straight to a blank page.
export function AuthSplash({ label }: { label: string }) {
  return (
    <div
      className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-10"
      style={{ background: "linear-gradient(135deg, #064E3B 0%, #059669 60%, #10B981 100%)" }}
    >
      <div className="famech-splash-in flex items-center gap-3.5">
        <div className="relative flex h-16 w-16 shrink-0 items-center justify-center">
          <span className="famech-heartbeat absolute inset-0 rounded-2xl bg-white/12 shadow-lg backdrop-blur-sm" />
          <Logo size={42} variant="white" priority />
        </div>
        <span className="text-3xl font-extrabold tracking-tight text-white">FOMEC</span>
      </div>

      <div className="famech-splash-in famech-splash-in-delay flex flex-col items-center gap-3">
        <div className="flex gap-1.5">
          <span className="famech-dot h-1.5 w-1.5 rounded-full bg-white/85" />
          <span className="famech-dot famech-dot-2 h-1.5 w-1.5 rounded-full bg-white/85" />
          <span className="famech-dot famech-dot-3 h-1.5 w-1.5 rounded-full bg-white/85" />
        </div>
        <p className="text-sm font-medium text-white/80">{label}</p>
      </div>
    </div>
  )
}
