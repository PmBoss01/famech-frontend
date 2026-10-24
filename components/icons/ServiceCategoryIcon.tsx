import { Wrench } from "lucide-react"

import type { ServiceCategory } from "@/lib/types"

// Mechanic keeps the Lucide wrench (fine as-is, and already currentColor-
// aware). Vulcanizer/Towing use the user-supplied icon artwork instead of
// Lucide's generic Disc/Truck — rendered via a CSS mask (the raster's alpha
// channel as the shape, `background-color: currentColor` as the fill)
// instead of an <img>, so it inherits whatever text color its container
// sets exactly like the wrench SVG does — same color in every state
// (active/inactive tab, light/dark theme) with a single asset, no separate
// light/dark variant needed.
export function ServiceCategoryIcon({ category, className }: { category: ServiceCategory; className?: string }) {
  if (category === "mechanic") {
    return <Wrench className={className} />
  }
  const src = `/icons/${category}.png`
  return (
    <span
      role="img"
      aria-hidden
      className={className}
      style={{
        display: "inline-block",
        backgroundColor: "currentColor",
        WebkitMaskImage: `url(${src})`,
        maskImage: `url(${src})`,
        WebkitMaskSize: "contain",
        maskSize: "contain",
        WebkitMaskRepeat: "no-repeat",
        maskRepeat: "no-repeat",
        WebkitMaskPosition: "center",
        maskPosition: "center",
      }}
    />
  )
}
