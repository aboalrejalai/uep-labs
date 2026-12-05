import { ICON_ALIASES, ICON_SVG } from "@/lib/board-icons"

/** A colourful icon from the board's local library, by name (older names go through aliases). */
export function BoardIcon({ name, size = 80, className, style }: { name: string; size?: number; className?: string; style?: React.CSSProperties }) {
  const body = ICON_SVG[ICON_ALIASES[name] ?? name] ?? ICON_SVG["sparkles"]
  return (
    <svg
      viewBox="0 0 32 32"
      width={size}
      height={size}
      aria-hidden
      className={className}
      style={style}
      // Trusted, generated at build time from the Fluent Emoji set (src/lib/board-icons.ts).
      dangerouslySetInnerHTML={{ __html: body }}
    />
  )
}
