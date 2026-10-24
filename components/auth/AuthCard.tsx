"use client"

import { motion } from "framer-motion"
import Link from "next/link"

import { ThemeToggle } from "@/components/theme-toggle"
import { Logo } from "@/components/brand/Logo"

// Scattered logo marks behind the card — percentage positions so they stay
// roughly put across screen sizes, each with its own size/rotation/opacity
// so the pattern reads as organic rather than a tiled grid.
const SCATTER_LOGOS = [
  // Far corners/edges, well outside the card either width.
  { top: "4%", left: "6%", size: 70, rotate: -18, opacity: 0.14 },
  { top: "10%", left: "80%", size: 96, rotate: 14, opacity: 0.12 },
  { top: "34%", left: "2%", size: 56, rotate: 9, opacity: 0.15 },
  { top: "30%", left: "95%", size: 60, rotate: -14, opacity: 0.11 },
  { top: "56%", left: "90%", size: 74, rotate: -11, opacity: 0.13 },
  { top: "78%", left: "8%", size: 104, rotate: 22, opacity: 0.11 },
  { top: "86%", left: "88%", size: 46, rotate: 18, opacity: 0.1 },
  { top: "4%", left: "48%", size: 42, rotate: 30, opacity: 0.09 },
  { top: "94%", left: "38%", size: 62, rotate: -26, opacity: 0.12 },

  // Flank the card directly — these were the empty bands right beside it.
  { top: "16%", left: "30%", size: 46, rotate: 20, opacity: 0.11 },
  { top: "38%", left: "22%", size: 52, rotate: -16, opacity: 0.13 },
  { top: "58%", left: "26%", size: 40, rotate: 12, opacity: 0.1 },
  { top: "76%", left: "32%", size: 56, rotate: -20, opacity: 0.12 },
  { top: "18%", left: "70%", size: 50, rotate: -18, opacity: 0.12 },
  { top: "40%", left: "76%", size: 44, rotate: 22, opacity: 0.1 },
  { top: "60%", left: "72%", size: 58, rotate: -14, opacity: 0.13 },
  { top: "80%", left: "68%", size: 46, rotate: 18, opacity: 0.11 },
]

export function AuthCard({
  title,
  subtitle,
  wide = false,
  children,
}: {
  title: string
  subtitle: string
  wide?: boolean
  children: React.ReactNode
}) {
  return (
    <div className="relative min-h-screen overflow-hidden flex items-center justify-center bg-background px-4 py-12">
      <div
        className="pointer-events-none absolute -left-32 -top-32 h-96 w-96 rounded-full opacity-40"
        style={{ background: "radial-gradient(circle, var(--accent) 0%, transparent 70%)" }}
      />
      <div
        className="pointer-events-none absolute -right-32 bottom-0 h-96 w-96 rounded-full opacity-40"
        style={{ background: "radial-gradient(circle, var(--accent) 0%, transparent 70%)" }}
      />
      {SCATTER_LOGOS.map((logo, i) => (
        // Plain CSS background rather than next/image: these are purely
        // decorative (aria-hidden), and Next's LCP/eager-loading heuristics
        // were flagging one of these as the page's Largest Contentful Paint
        // element, which they should never be considered for.
        <div
          key={i}
          aria-hidden
          className="pointer-events-none absolute hidden bg-contain bg-center bg-no-repeat sm:block"
          style={{
            top: logo.top,
            left: logo.left,
            width: logo.size,
            aspectRatio: "1 / 1",
            opacity: logo.opacity,
            transform: `rotate(${logo.rotate}deg)`,
            backgroundImage: "url(/logo-wordmark.png)",
          }}
        />
      ))}
      <ThemeToggle className="fixed right-4 top-4 z-10 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-foreground/70 transition-colors hover:bg-accent hover:text-accent-foreground" />
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
        className={`relative w-full ${wide ? "max-w-lg" : "max-w-sm"}`}
      >
        <Link href="/" className="flex items-center gap-2 justify-center mb-8">
          <Logo size={36} priority />
          <span className="text-lg font-bold tracking-tight">FOMEC</span>
        </Link>

        <div className="rounded-[20px] border border-primary/10 bg-card text-card-foreground shadow-xl shadow-primary/5 p-8">
          <div className="mb-6 text-center">
            <h1 className="text-xl font-bold tracking-tight">{title}</h1>
            <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>
          </div>
          {children}
        </div>
      </motion.div>
    </div>
  )
}
