"use client"

import Image from "next/image"
import Link from "next/link"
import dynamic from "next/dynamic"
import { motion, useReducedMotion } from "framer-motion"
import { ArrowRight, Check, CreditCard, Handshake, MapPin, Mic } from "lucide-react"

import { Button } from "@/components/ui/button"
import { ThemeToggle } from "@/components/theme-toggle"
import { Logo } from "@/components/brand/Logo"
import { ServiceCategoryIcon } from "@/components/icons/ServiceCategoryIcon"
import { LandingChatWidget } from "@/components/marketing/LandingChatWidget"
import {
  DrawLine,
  DriftingGlow,
  Reveal,
  ScrollProgress,
  Stagger,
  StaggerItem,
  WordReveal,
} from "@/components/marketing/motion"
import type { ServiceCategory } from "@/lib/types"

// Leaflet touches `window` at module-load time, which crashes server-side
// rendering even inside a client component (Next still SSRs the initial
// HTML) — load it client-only, after the rest of the page has painted.
const MapHero = dynamic(() => import("@/components/marketing/MapHero").then((m) => m.MapHero), {
  ssr: false,
  loading: () => <div className="h-full w-full animate-pulse bg-white/10" />,
})

const NAV_LINKS = [
  { href: "#services", label: "Services" },
  { href: "#how-it-works", label: "How it works" },
  { href: "#about", label: "About" },
]

const FEATURES: { category: ServiceCategory; title: string; description: string }[] = [
  {
    category: "mechanic",
    title: "Mechanic — Car Repair",
    description: "On-site engine, brake, and general repairs from verified mechanics.",
  },
  {
    category: "vulcanizer",
    title: "Vulcanizer — Tire Help",
    description: "Flat, burst, or worn tyres patched or replaced right where you are.",
  },
  {
    category: "towing",
    title: "Towing — Vehicle Recovery",
    description: "Can't be fixed roadside? A tow operator gets you and your car to safety.",
  },
]

const STEPS = [
  {
    number: "01",
    icon: MapPin,
    title: "Describe the problem",
    description: "Text, a photo, or a voice note — whichever is easiest by the roadside.",
  },
  {
    number: "02",
    icon: Handshake,
    title: "Get matched",
    description: "The nearest available, verified mechanic, vulcanizer, or tow operator is notified and can accept instantly.",
  },
  {
    number: "03",
    icon: CreditCard,
    title: "Get back on the road",
    description: "Help comes to you, sorts the problem on the spot, and you pay securely from the app.",
  },
]

const EASE = [0.22, 1, 0.36, 1] as const

// Shared hover motion for the cards: lift, and let the icon tilt and grow.
const cardHover = { y: -8, transition: { type: "spring" as const, stiffness: 300, damping: 20 } }
const iconHover = { rotate: -8, scale: 1.12, transition: { type: "spring" as const, stiffness: 400, damping: 12 } }

export default function Home() {
  const reduce = useReducedMotion()

  return (
    <div className="flex flex-1 flex-col bg-background">
      <ScrollProgress />

      <header
        className="sticky top-0 z-20 bg-background/85 backdrop-blur-sm"
        style={{ boxShadow: "0 1px 3px rgba(5,150,105,0.1)" }}
      >
        <motion.div
          initial={reduce ? false : { opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: EASE }}
          className="mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-4"
        >
          <Link href="/" className="group flex items-center gap-2">
            <motion.span whileHover={{ rotate: -10, scale: 1.08 }} transition={{ type: "spring", stiffness: 350, damping: 14 }}>
              <Logo size={36} priority />
            </motion.span>
            <span className="text-xl font-bold tracking-tight">FOMEC</span>
          </Link>
          <nav className="hidden items-center gap-7 text-sm font-semibold text-foreground/75 md:flex">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="relative py-1 transition-colors hover:text-primary after:absolute after:inset-x-0 after:-bottom-0.5 after:h-0.5 after:origin-left after:scale-x-0 after:rounded-full after:bg-primary after:transition-transform after:duration-300 hover:after:scale-x-100"
              >
                {link.label}
              </a>
            ))}
          </nav>
          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              nativeButton={false}
              render={<Link href="/login" />}
              className="border-primary/30 text-primary hover:bg-accent hover:text-accent-foreground"
            >
              Sign in
            </Button>
            <Button
              nativeButton={false}
              render={<Link href="/register" />}
              className="bg-[#059669] text-white hover:bg-[#047857]"
            >
              Get started
            </Button>
            <ThemeToggle className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-foreground/70 transition-colors hover:bg-accent hover:text-accent-foreground" />
          </div>
        </motion.div>
      </header>

      {/* Hero — emerald gradient, real map spanning to the viewport edge on large screens */}
      <section className="relative overflow-hidden lg:min-h-[600px]">
        <div
          className="absolute inset-0"
          style={{ background: "linear-gradient(135deg, #064E3B 0%, #059669 60%, #10B981 100%)" }}
        />
        {/* Slow-drifting light behind the headline gives the gradient some life. */}
        <DriftingGlow
          color="rgba(110,231,183,0.35)"
          className="pointer-events-none absolute -left-24 top-10 h-[420px] w-[420px] rounded-full blur-2xl"
        />
        <DriftingGlow
          color="rgba(4,120,87,0.55)"
          className="pointer-events-none absolute bottom-[-120px] left-[30%] h-[380px] w-[380px] rounded-full blur-2xl"
        />

        {/* Map — a sibling of the max-w-6xl text wrapper below, so on large screens
            `right-0` reaches the real viewport edge, not the content column's edge. */}
        <motion.div
          initial={reduce ? false : { opacity: 0, x: 48 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 1, ease: EASE, delay: 0.2 }}
          className="relative h-[360px] w-full px-6 pb-16 lg:absolute lg:inset-y-0 lg:right-0 lg:h-full lg:w-[68%] lg:px-0 lg:pb-0"
        >
          <svg width="0" height="0" className="absolute">
            <defs>
              <clipPath id="mapBlobClip" clipPathUnits="objectBoundingBox">
                <path d="M0.12,0 L1,0 L1,1 L0.12,1 C0.02,0.9 0,0.78 0.06,0.66 C0.11,0.56 0.01,0.46 0.05,0.36 C0.09,0.26 0.02,0.14 0.08,0.05 C0.09,0.03 0.1,0.01 0.12,0 Z" />
              </clipPath>
              {/* Same organic boundary as the clip above, but filled with a
                  black-to-white gradient instead of cut as a hard edge — used
                  as a mask so the map fades into the hero background along
                  the curve itself, instead of a straight rectangle laid on top. */}
              <linearGradient id="mapBlobFadeGradient" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0" stopColor="#000000" />
                <stop offset="0.22" stopColor="#8a8a8a" />
                <stop offset="0.42" stopColor="#ffffff" />
              </linearGradient>
              <mask id="mapBlobFade" maskContentUnits="objectBoundingBox">
                <path
                  d="M0.12,0 L1,0 L1,1 L0.12,1 C0.02,0.9 0,0.78 0.06,0.66 C0.11,0.56 0.01,0.46 0.05,0.36 C0.09,0.26 0.02,0.14 0.08,0.05 C0.09,0.03 0.1,0.01 0.12,0 Z"
                  fill="url(#mapBlobFadeGradient)"
                />
              </mask>
            </defs>
          </svg>
          <div className="h-full w-full overflow-hidden rounded-2xl lg:rounded-none">
            <div className="h-full w-full lg:[clip-path:url(#mapBlobClip)] lg:[mask-image:url(#mapBlobFade)] lg:[-webkit-mask-image:url(#mapBlobFade)]">
              <MapHero />
            </div>
          </div>
        </motion.div>

        <div className="relative mx-auto flex w-full max-w-6xl lg:h-[600px] lg:items-center">
          <motion.div
            aria-hidden
            initial={reduce ? false : { opacity: 0, rotate: -12 }}
            animate={{ opacity: 0.14, rotate: 0 }}
            transition={{ duration: 1.4, ease: EASE, delay: 0.3 }}
            className="pointer-events-none absolute left-[-180px] top-1/2 z-0 hidden w-[340px] -translate-y-1/2 bg-contain bg-center bg-no-repeat lg:block"
            style={{ aspectRatio: "1 / 1", backgroundImage: "url(/logo-wordmark.png)" }}
          />
          <Stagger onLoad stagger={0.11} className="relative z-10 flex flex-col items-start gap-6 px-6 py-16 lg:max-w-[44%] lg:py-0">
            <StaggerItem>
              <div className="inline-flex w-fit items-center gap-2 rounded-full bg-white/15 px-3.5 py-1.5 text-[13px] font-semibold text-white backdrop-blur-sm">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 2 2 7l10 5 10-5-10-5Z" />
                  <path d="M2 17l10 5 10-5" />
                  <path d="M2 12l10 5 10-5" />
                </svg>
                Now in Ghana
                <Image src="/ghana-flag.png" alt="Ghana" width={512} height={512} className="h-4 w-4 object-contain" />
              </div>
            </StaggerItem>
            <h1 className="text-4xl font-bold leading-[1.06] tracking-tight text-balance text-white sm:text-5xl">
              <WordReveal text="Broken down? Help is on the" delay={0.25} />{" "}
              <span style={{ color: "#D1FAE5" }}>
                <WordReveal text="way." delay={0.25 + 6 * 0.07} />
              </span>
            </h1>
            <StaggerItem>
              <p className="max-w-md text-lg leading-relaxed text-balance text-white/85">
                Whether it&apos;s a mechanic, a vulcanizer, or a tow truck — describe the problem, drop your pin, and
                the nearest verified provider comes to you, wherever you are in Ghana.
              </p>
            </StaggerItem>
            <StaggerItem>
              <div className="flex flex-col gap-3 pt-1 sm:flex-row">
                <Button
                  size="lg"
                  nativeButton={false}
                  render={<Link href="/register" />}
                  className="group/cta bg-white text-emerald-700 hover:bg-white/90"
                >
                  Get roadside help
                  <ArrowRight className="transition-transform duration-300 group-hover/cta:translate-x-1" />
                </Button>
                <Button
                  size="lg"
                  variant="outline"
                  nativeButton={false}
                  render={<Link href="/register" />}
                  className="border-white/40 bg-transparent text-white hover:border-white hover:bg-white hover:text-emerald-700 dark:border-white/40 dark:bg-transparent dark:hover:border-white dark:hover:bg-white dark:hover:text-emerald-700"
                >
                  I&apos;m a service provider
                </Button>
              </div>
            </StaggerItem>
            <StaggerItem>
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-1 text-[13px] text-white/80">
                <span className="flex items-center gap-1.5">
                  <Check className="h-4 w-4 text-white" />
                  Verified providers only
                </span>
                <span className="flex items-center gap-1.5">
                  <Check className="h-4 w-4 text-white" />
                  No account needed to browse
                </span>
              </div>
            </StaggerItem>
          </Stagger>
        </div>
      </section>

      <section id="services" className="relative mx-auto w-full max-w-6xl scroll-mt-20 px-6 py-20">
        <DriftingGlow
          color="var(--accent)"
          className="pointer-events-none absolute -left-24 top-0 h-72 w-72 rounded-full opacity-60"
        />
        <Reveal>
          <p className="relative mb-2 text-center text-[13px] font-bold uppercase tracking-widest text-primary">
            Services
          </p>
          <h2 className="relative mb-10 text-center text-[30px] font-bold tracking-tight">
            Whatever the problem, help is nearby
          </h2>
        </Reveal>
        <Stagger stagger={0.14} className="relative grid gap-5 sm:grid-cols-3">
          {FEATURES.map((feature) => (
            <StaggerItem key={feature.title}>
              <motion.div
                whileHover={reduce ? undefined : cardHover}
                className="group relative h-full overflow-hidden rounded-[20px] border border-primary/10 bg-gradient-to-br from-card to-accent/50 p-7 shadow-sm transition-[box-shadow,border-color] duration-300 hover:border-primary/30 hover:shadow-xl hover:shadow-primary/15"
              >
                <div className="pointer-events-none absolute -right-10 -top-10 h-36 w-36 rounded-full bg-primary/15 opacity-0 blur-2xl transition-opacity duration-300 group-hover:opacity-100" />
                {/* A light sweep crosses the card on hover. */}
                <div className="pointer-events-none absolute inset-y-0 -left-1/2 w-1/3 -skew-x-12 bg-gradient-to-r from-transparent via-white/40 to-transparent opacity-0 transition-all duration-700 group-hover:left-[130%] group-hover:opacity-100 dark:via-white/10" />
                <motion.span
                  whileHover={reduce ? undefined : iconHover}
                  className="relative flex h-[46px] w-[46px] items-center justify-center rounded-2xl text-white shadow-md"
                  style={{ background: "linear-gradient(135deg, #059669, #34D399)" }}
                >
                  <ServiceCategoryIcon category={feature.category} className="h-5.5 w-5.5" />
                </motion.span>
                <h3 className="relative mt-5 text-base font-bold">{feature.title}</h3>
                <p className="relative mt-1.5 text-[14.5px] leading-relaxed text-muted-foreground">{feature.description}</p>
              </motion.div>
            </StaggerItem>
          ))}
        </Stagger>
      </section>

      <section id="how-it-works" style={{ background: "#022C1F" }} className="relative scroll-mt-20 overflow-hidden py-20">
        <DriftingGlow
          color="#34D399"
          className="pointer-events-none absolute left-1/2 top-0 h-96 w-96 -translate-x-1/2 rounded-full opacity-20"
        />
        <div className="relative mx-auto max-w-5xl px-6">
          <Reveal>
            <p className="mb-2 text-center text-[13px] font-bold uppercase tracking-widest" style={{ color: "#34D399" }}>
              How it works
            </p>
            <h2 className="mb-14 text-center text-[30px] font-bold tracking-tight text-white">
              From breakdown to back on the road
            </h2>
          </Reveal>
          <div className="relative">
            <DrawLine className="pointer-events-none absolute left-[16.5%] right-[16.5%] top-[34px] hidden h-px sm:block" />
            <Stagger stagger={0.18} className="relative grid gap-6 sm:grid-cols-3">
              {STEPS.map((step) => (
                <StaggerItem key={step.number}>
                  <motion.div
                    whileHover={reduce ? undefined : cardHover}
                    className="group relative flex h-full flex-col items-center gap-4 rounded-2xl border border-white/10 bg-white/5 p-7 text-center backdrop-blur-sm transition-[background-color,box-shadow,border-color] duration-300 hover:border-white/25 hover:bg-white/[0.09] hover:shadow-xl hover:shadow-black/20"
                  >
                    <motion.span
                      whileHover={reduce ? undefined : iconHover}
                      className="relative flex h-14 w-14 items-center justify-center rounded-2xl text-white shadow-lg shadow-black/20"
                      style={{ background: "linear-gradient(135deg, #059669, #34D399)" }}
                    >
                      {/* Ripple that rings out from each step icon, offset per card. */}
                      <span
                        aria-hidden
                        className="absolute inset-0 rounded-2xl border border-emerald-300/60 motion-safe:animate-[famech-ripple_2.8s_ease-out_infinite]"
                        style={{ animationDelay: `${(Number(step.number) - 1) * 0.6}s` }}
                      />
                      <step.icon className="h-6 w-6" />
                    </motion.span>
                    <span className="text-[13px] font-bold" style={{ color: "#34D399" }}>
                      {step.number}
                    </span>
                    <h4 className="text-[17px] font-bold text-white">{step.title}</h4>
                    <p className="text-[14.5px] leading-relaxed" style={{ color: "#A8A29E" }}>
                      {step.description}
                    </p>
                  </motion.div>
                </StaggerItem>
              ))}
            </Stagger>
          </div>
        </div>
      </section>

      <section id="about" className="relative mx-auto w-full max-w-4xl scroll-mt-20 px-6 py-20 text-center">
        <DriftingGlow
          color="var(--accent)"
          className="pointer-events-none absolute -right-24 bottom-0 h-72 w-72 rounded-full opacity-50"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute left-[-140px] top-[82%] hidden w-[300px] -translate-y-1/2 bg-contain bg-center bg-no-repeat opacity-[0.12] lg:block"
          style={{ aspectRatio: "1 / 1", backgroundImage: "url(/logo-wordmark.png)" }}
        />
        <Reveal>
          <p className="relative text-[13px] font-bold uppercase tracking-widest text-primary">About us</p>
          <h2 className="relative mt-2 text-[26px] font-bold tracking-tight">Built for Ghana&apos;s roads</h2>
        </Reveal>
        <Reveal delay={0.1}>
          <p className="relative mx-auto mt-4 max-w-2xl text-[15px] leading-relaxed text-muted-foreground">
            FOMEC — Find On-road Mechanical &amp; Emergency Care — connects stranded drivers with nearby, verified
            mechanics, vulcanizers, and tow operators — because a breakdown shouldn&apos;t mean hours of waiting or
            guessing who to call. We&apos;re starting in Accra, vetting every provider on the platform by hand, and
            growing city by city from there.
          </p>
        </Reveal>
        <Stagger stagger={0.1} className="relative mt-7 flex flex-wrap items-center justify-center gap-3">
          {["Hand-vetted providers", "Based in Accra", "Growing city by city"].map((label) => (
            <StaggerItem key={label}>
              <motion.span
                whileHover={reduce ? undefined : { y: -3, scale: 1.04 }}
                className="inline-block rounded-full border bg-card px-4 py-1.5 text-[13px] font-semibold text-foreground/80 transition-colors hover:border-primary/40 hover:text-primary"
              >
                {label}
              </motion.span>
            </StaggerItem>
          ))}
        </Stagger>
      </section>

      <section className="relative mx-auto flex w-full max-w-6xl flex-col items-center gap-5 overflow-hidden px-6 pb-20 pt-6 text-center">
        <DriftingGlow
          color="var(--accent)"
          className="pointer-events-none absolute right-0 top-0 h-80 w-80 rounded-full opacity-50"
        />
        <Reveal className="relative">
          <h2 className="text-[28px] font-bold tracking-tight">Ready when your car isn&apos;t.</h2>
        </Reveal>
        <Reveal delay={0.1} className="relative flex flex-col items-center gap-5">
          <div className="flex gap-3">
            <Button
              size="lg"
              nativeButton={false}
              render={<Link href="/register" />}
              className="group/cta relative bg-[#059669] text-white hover:bg-[#047857]"
            >
              {/* Soft pulse ring draws the eye to the one main action. */}
              <span
                aria-hidden
                className="pointer-events-none absolute inset-0 rounded-lg ring-2 ring-emerald-400/60 motion-safe:animate-[famech-ripple_2.4s_ease-out_infinite]"
              />
              Get roadside help
              <ArrowRight className="transition-transform duration-300 group-hover/cta:translate-x-1" />
            </Button>
            <Button
              size="lg"
              variant="outline"
              nativeButton={false}
              render={<Link href="/register" />}
              className="hover:border-[#059669] hover:bg-[#059669] hover:text-white"
            >
              I&apos;m a service provider
            </Button>
          </div>
          <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Mic className="h-3.5 w-3.5" />
            Text, photo, or voice — describe it however is easiest.
          </p>
        </Reveal>
      </section>

      <footer className="mx-auto flex w-full max-w-6xl items-center justify-between border-t px-6 py-7">
        <div className="flex items-center gap-2 text-[13px] text-muted-foreground">
          <Logo size={22} />
          FOMEC — on-demand roadside assistance, Ghana
        </div>
        <span className="text-[13px] text-muted-foreground/70">© 2026 FOMEC</span>
      </footer>

      <LandingChatWidget />
    </div>
  )
}
