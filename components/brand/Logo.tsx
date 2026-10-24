import Image from "next/image"

// public/logo.png has a lot of transparent horizontal padding baked into its
// canvas (1536x1024) around the actual badge glyph, which made it read as
// too small with a big gap before the "FOMEC" text next to it. A fixed
// container + object-cover crops that padding away instead of shrinking the
// glyph to fit it, at a ratio (~1.167:1) tuned to the badge's real bounds.
export function Logo({
  size = 36,
  className,
  priority,
  variant = "default",
}: {
  size?: number
  className?: string
  priority?: boolean
  // "white" is a plain white silhouette of the same glyph — for placing the
  // mark on the brand-green gradient (auth splash) where the default
  // green-on-green version has almost no contrast.
  variant?: "default" | "white"
}) {
  const width = Math.round(size * 1.1667)
  return (
    <span
      className={className}
      style={{ position: "relative", height: size, width, display: "inline-block", overflow: "hidden", flexShrink: 0 }}
    >
      <Image
        src={variant === "white" ? "/logo-white.png" : "/logo.png"}
        alt="FOMEC"
        fill
        priority={priority}
        sizes={`${width}px`}
        className="object-cover object-center"
      />
    </span>
  )
}
