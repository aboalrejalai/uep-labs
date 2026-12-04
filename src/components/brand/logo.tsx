import { cn } from "@/lib/utils"

// The UEP Labs mark: a teal board on its stand with a rising yellow line drawn on it
// (a lesson that is drawn while it is explained). Same drawing as src/app/icon.svg.
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" fill="none" aria-hidden className={cn("size-8 shrink-0", className)}>
      <rect width="64" height="64" rx="16" fill="#037272" />
      <rect x="11" y="12" width="42" height="30" rx="6" stroke="#fff" strokeWidth="4" />
      <path d="M32 42v9M23 52h18" stroke="#fff" strokeWidth="4" strokeLinecap="round" />
      <path d="M18 35c5 0 7-9 12-7s6 2 9-3 5-6 7-7" stroke="#ffd84d" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="46" cy="18" r="3.2" fill="#ffd84d" />
    </svg>
  )
}

/** Mark plus name, for the header. */
export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn("flex items-center gap-2", className)}>
      <LogoMark className="size-7" />
      <span className="grid text-start leading-tight">
        <span className="text-sm font-bold text-foreground">UEP Labs</span>
        <span className="text-[11px] text-muted-foreground">السبورة الذكية</span>
      </span>
    </span>
  )
}
