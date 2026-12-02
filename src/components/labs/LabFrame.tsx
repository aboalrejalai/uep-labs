"use client"

import * as React from "react"
import { Loader2 } from "lucide-react"
import { type Lab, onlineUrl } from "@/lib/labs/catalog"
import { cn } from "@/lib/utils"

/**
 * One PhET simulation in a frame. It runs from the local copy (public/phet, saved by
 * `bun run labs:download`) when there is one, and from phet.colorado.edu otherwise.
 */
export function LabFrame({ lab, className }: { lab: Lab; className?: string }) {
  const [src, setSrc] = React.useState<string | null>(null)
  const [loaded, setLoaded] = React.useState(false)

  React.useEffect(() => {
    let alive = true
    const local = `/phet/${lab.slug}.html`
    fetch(local, { method: "HEAD" })
      .then((r) => alive && setSrc(r.ok ? local : onlineUrl(lab)))
      .catch(() => alive && setSrc(onlineUrl(lab)))
    return () => {
      alive = false
    }
  }, [lab])

  return (
    <div className={cn("relative size-full bg-white", className)}>
      {!loaded && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-sm text-[#55555c]">
          <Loader2 className="size-6 animate-spin" />
          يجهّز المعمل…
        </div>
      )}
      {src && (
        <iframe
          key={src}
          src={src}
          title={lab.title}
          onLoad={() => setLoaded(true)}
          allow="fullscreen; autoplay"
          allowFullScreen
          className="relative size-full border-0"
        />
      )}
    </div>
  )
}
