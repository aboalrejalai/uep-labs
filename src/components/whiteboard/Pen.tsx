// The purple pen that follows the writing. Its tip sits at the bottom-left of the drawing.
export function PenIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" width={44} height={44} aria-hidden className={className}>
      <g transform="rotate(-38 24 24)">
        <rect x="19" y="2" width="10" height="30" rx="3" fill="#7c5cff" />
        <rect x="19" y="2" width="4" height="30" rx="2" fill="#9d85ff" />
        <rect x="19" y="27" width="10" height="5" fill="#5b3fe0" />
        <path d="M19 32 L29 32 L24 44 Z" fill="#f4d9b8" />
        <path d="M22.4 40.2 L25.6 40.2 L24 44 Z" fill="#1d1d1f" />
      </g>
    </svg>
  )
}

/**
 * A pen track that covers its parent: the pen starts at the right edge and slides to the
 * left edge over `durationMs`, so it follows text revealed from right to left.
 */
export function PenTrack({ delayMs, durationMs }: { delayMs: number; durationMs: number }) {
  return (
    <span
      aria-hidden
      className="anim-pen pointer-events-none absolute inset-0 z-10"
      style={{ animationDelay: `${delayMs}ms`, animationDuration: `${durationMs}ms` }}
    >
      <span className="absolute top-1/2 -mt-10 -right-9 block">
        <PenIcon className="pen-bob drop-shadow-[0_3px_3px_rgba(0,0,0,0.18)]" />
      </span>
    </span>
  )
}
