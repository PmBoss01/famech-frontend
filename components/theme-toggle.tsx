"use client"

import { useEffect, useState } from "react"
import { useTheme } from "next-themes"
import { Moon, Sun } from "lucide-react"

export function ThemeToggle({ className }: { className?: string }) {
  const { resolvedTheme, setTheme } = useTheme()
  // next-themes only knows the real theme after mount (it reads localStorage
  // client-side) — rendering a fixed icon before that would briefly show the
  // wrong one and mismatch the server-rendered HTML.
  const [mounted, setMounted] = useState(false)
  useEffect(() => {
    // Standard next-themes hydration guard: server and first client render
    // must match (theme is unknown server-side), so flipping this after
    // mount is the point, not an effect misuse.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMounted(true)
  }, [])

  if (!mounted) {
    return <span aria-hidden className={className} />
  }

  const isDark = resolvedTheme === "dark"
  return (
    <button
      type="button"
      aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
      onClick={() => setTheme(isDark ? "light" : "dark")}
      className={className}
    >
      {isDark ? <Sun className="h-4.5 w-4.5" /> : <Moon className="h-4.5 w-4.5" />}
    </button>
  )
}
