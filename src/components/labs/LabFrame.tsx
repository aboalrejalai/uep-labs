"use client"

import * as React from "react"
import { Maximize2, Minimize2, RotateCcw } from "lucide-react"
import { type Lab, SUBJECTS, labIcon, onlineUrl } from "@/lib/labs/catalog"
import { LogoMark } from "@/components/brand/logo"
import { cn } from "@/lib/utils"

// The PhET globals the frame touches. The local copy is served from our own origin, so the
// page can reach the running simulation and hide the PhET bar under it.
type PhetWindow = Window & { phet?: { joist?: { sim?: { navigationBar?: { visible: boolean } } } } }

/**
 * One PhET simulation in UEP Labs' own frame. The local copy (public/phet, saved by
 * `bun run labs:download`) opens on its first screen with PhET's loading screen and bottom
 * bar hidden, so only the experiment shows. Without a local copy it runs from
 * phet.colorado.edu as PhET ships it. The credit line stays, as CC BY 4.0 requires.
 */
export function LabFrame({ lab, header = false, className }: { lab: Lab; header?: boolean; className?: string }) {
  const [src, setSrc] = React.useState<string | null>(null)
  const [ready, setReady] = React.useState(false)
  const [run, setRun] = React.useState(0)
  const [full, setFull] = React.useState(false)
  const box = React.useRef<HTMLDivElement>(null)
  const frame = React.useRef<HTMLIFrameElement>(null)

  React.useEffect(() => {
    let alive = true
    const local = `/phet/${lab.slug}.html`
    fetch(local, { method: "HEAD" })
      .then((r) => alive && setSrc(r.ok ? `${local}?screens=1` : onlineUrl(lab)))
      .catch(() => alive && setSrc(onlineUrl(lab)))
    return () => {
      alive = false
    }
  }, [lab])

  // Wait for the simulation to be built, hide its bar, then show it.
  React.useEffect(() => {
    if (!src) return
    // eslint-disable-next-line react-hooks/set-state-in-effect -- a new run starts hidden behind our loader
    setReady(false)
    if (!src.startsWith("/")) return // phet.colorado.edu: other origin, shown on load
    let tries = 0
    const timer = window.setInterval(() => {
      tries++
      try {
        const sim = (frame.current?.contentWindow as PhetWindow | null)?.phet?.joist?.sim
        const splash = frame.current?.contentDocument?.getElementById("splash-container")
        if (sim?.navigationBar && !splash) {
          sim.navigationBar.visible = false
          window.clearInterval(timer)
          setReady(true)
        }
      } catch {
        // Not reachable yet.
      }
      if (tries > 150) {
        window.clearInterval(timer)
        setReady(true)
      }
    }, 100)
    return () => window.clearInterval(timer)
  }, [src, run])

  React.useEffect(() => {
    const onChange = () => setFull(document.fullscreenElement === box.current)
    document.addEventListener("fullscreenchange", onChange)
    return () => document.removeEventListener("fullscreenchange", onChange)
  }, [])

  const toggleFull = () => {
    if (document.fullscreenElement) void document.exitFullscreen()
    else void box.current?.requestFullscreen()
  }

  const subject = SUBJECTS[lab.subject]

  return (
    <div ref={box} className={cn("flex size-full flex-col bg-white", className)} dir="rtl">
      {header && (
        <div className="flex shrink-0 items-center gap-2.5 border-b border-black/10 bg-white px-3 py-2">
          {/* eslint-disable-next-line @next/next/no-img-element -- local SVG icon */}
          <img src={labIcon(lab.id)} alt="" className="size-8" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-bold text-[#1d1d1f]">{lab.title}</p>
            <p className="flex items-center gap-1.5 text-[11px] text-[#55555c]">
              <span className="size-1.5 rounded-full bg-[#12b76a]" />
              معمل تفاعلي · <span style={{ color: subject.color }}>{subject.title}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={() => setRun((r) => r + 1)}
            aria-label="أعد التجربة من البداية"
            title="من البداية"
            className="flex size-9 items-center justify-center rounded-full text-[#55555c] hover:bg-black/5"
          >
            <RotateCcw className="size-4" />
          </button>
          <button
            type="button"
            onClick={toggleFull}
            aria-label={full ? "صغّر المعمل" : "المعمل بملء الشاشة"}
            title={full ? "تصغير" : "ملء الشاشة"}
            className="flex size-9 items-center justify-center rounded-full text-[#55555c] hover:bg-black/5"
          >
            {full ? <Minimize2 className="size-4" /> : <Maximize2 className="size-4" />}
          </button>
        </div>
      )}

      <div className="relative min-h-0 flex-1">
        {!ready && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-white text-sm text-[#55555c]">
            <LogoMark className="size-12 animate-pulse" />
            يجهّز المعمل…
          </div>
        )}
        {src && (
          <iframe
            ref={frame}
            key={`${src}#${run}`}
            src={src}
            title={lab.title}
            onLoad={() => !src.startsWith("/") && setReady(true)}
            allow="fullscreen; autoplay"
            className="size-full border-0"
          />
        )}
      </div>

      {header && <p className="shrink-0 bg-white py-1 text-center text-[10px] text-[#8a8a90]">محاكاة PhET، جامعة كولورادو بولدر (CC BY 4.0)</p>}
    </div>
  )
}
