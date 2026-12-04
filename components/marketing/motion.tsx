"use client"

import { useRef } from "react"
import {
  motion,
  useInView,
  useReducedMotion,
  useScroll,
  useSpring,
  type Variants,
} from "framer-motion"

const EASE = [0.22, 1, 0.36, 1] as const

/** Thin emerald bar across the top that fills as the page is scrolled. */
export function ScrollProgress() {
  const { scrollYProgress } = useScroll()
  const scaleX = useSpring(scrollYProgress, { stiffness: 120, damping: 28, mass: 0.3 })
  return (
    <motion.div
      aria-hidden
      style={{ scaleX }}
      className="fixed inset-x-0 top-0 z-50 h-[3px] origin-left bg-gradient-to-r from-emerald-400 via-emerald-500 to-teal-400"
    />
  )
}

/** Fades and rises into place once, as it scrolls into view. */
export function Reveal({
  children,
  delay = 0,
  y = 24,
  className,
}: {
  children: React.ReactNode
  delay?: number
  y?: number
  className?: string
}) {
  const reduce = useReducedMotion()
  return (
    <motion.div
      className={className}
      initial={reduce ? false : { opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-10% 0px" }}
      transition={{ duration: 0.65, ease: EASE, delay }}
    >
      {children}
    </motion.div>
  )
}

const groupVariants: Variants = {
  hidden: {},
  show: (stagger: number) => ({ transition: { staggerChildren: stagger, delayChildren: 0.05 } }),
}
const itemVariants: Variants = {
  hidden: { opacity: 0, y: 28 },
  show: { opacity: 1, y: 0, transition: { duration: 0.6, ease: EASE } },
}

/** A group whose StaggerItem children enter one after another. */
export function Stagger({
  children,
  className,
  stagger = 0.1,
  onLoad = false,
}: {
  children: React.ReactNode
  className?: string
  stagger?: number
  /** Play on mount instead of when scrolled into view (for the hero). */
  onLoad?: boolean
}) {
  const reduce = useReducedMotion()
  return (
    <motion.div
      className={className}
      variants={groupVariants}
      custom={stagger}
      initial={reduce ? "show" : "hidden"}
      animate={onLoad ? "show" : undefined}
      whileInView={onLoad ? undefined : "show"}
      viewport={{ once: true, margin: "-10% 0px" }}
    >
      {children}
    </motion.div>
  )
}

export function StaggerItem({
  children,
  className,
}: {
  children: React.ReactNode
  className?: string
}) {
  return (
    <motion.div className={className} variants={itemVariants}>
      {children}
    </motion.div>
  )
}

/** Headline whose words rise one by one from behind a mask. */
export function WordReveal({
  text,
  className,
  delay = 0,
}: {
  text: string
  className?: string
  delay?: number
}) {
  const reduce = useReducedMotion()
  const words = text.split(" ")
  return (
    <span className={className} aria-label={text}>
      {words.map((w, i) => (
        <span key={i} aria-hidden className="inline-block overflow-hidden pb-[0.1em] align-bottom">
          <motion.span
            className="inline-block"
            initial={reduce ? false : { y: "110%" }}
            animate={{ y: 0 }}
            transition={{ duration: 0.8, ease: EASE, delay: delay + i * 0.07 }}
          >
            {w}
            {i < words.length - 1 ? " " : ""}
          </motion.span>
        </span>
      ))}
    </span>
  )
}

/** A line that draws itself left to right when it scrolls into view. */
export function DrawLine({ className }: { className?: string }) {
  const ref = useRef<HTMLDivElement>(null)
  const inView = useInView(ref, { once: true, margin: "-20% 0px" })
  const reduce = useReducedMotion()
  return (
    <div ref={ref} aria-hidden className={className}>
      <motion.div
        className="h-full w-full origin-left bg-gradient-to-r from-transparent via-emerald-300/50 to-transparent"
        initial={reduce ? false : { scaleX: 0 }}
        animate={inView ? { scaleX: 1 } : undefined}
        transition={{ duration: 1.2, ease: EASE, delay: 0.3 }}
      />
    </div>
  )
}

/** Soft glow that drifts slowly; purely decorative. */
export function DriftingGlow({ className, color }: { className?: string; color: string }) {
  const reduce = useReducedMotion()
  return (
    <motion.div
      aria-hidden
      className={className}
      style={{ background: `radial-gradient(circle, ${color} 0%, transparent 70%)` }}
      animate={reduce ? undefined : { x: [0, 40, -20, 0], y: [0, -30, 20, 0], scale: [1, 1.15, 0.95, 1] }}
      transition={{ duration: 18, repeat: Infinity, ease: "easeInOut" }}
    />
  )
}
