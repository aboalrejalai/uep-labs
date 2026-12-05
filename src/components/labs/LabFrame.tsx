"use client"

import * as React from "react"
import { Info, Maximize2, Minimize2, RotateCcw } from "lucide-react"
import { type Lab, SUBJECTS, labIcon, onlineUrl } from "@/lib/labs/catalog"
import { LogoMark } from "@/components/brand/logo"
import { cn } from "@/lib/utils"
import { applySkin, applyTheme, simOf } from "./skin"


/**
 * One PhET simulation in UEP Labs' own frame. The local copy (public/phet, saved by
 * `bun run labs:download`) opens on its first screen in UEP Labs' look (skin.ts): PhET's
 * loading screen and bar hidden, the board's colours and font. Without a local copy it runs from
 * phet.colorado.edu as PhET ships it. The CC BY 4.0 credit sits behind the (i) in the lab's title bar.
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

  // Wait for the simulation to be built, dress it in our look, then show it. The skin runs
  // again every second and a half, so labels the student adds get the font too.
  React.useEffect(() => {
    if (!src) return
    // eslint-disable-next-line react-hooks/set-state-in-effect -- a new run starts hidden behind our loader
    setReady(false)
    if (!src.startsWith("/")) return // phet.colorado.edu: other origin, shown on load
    let tries = 0
    let keep: number | undefined
    const timer = window.setInterval(() => {
      tries++
      const phet = simOf(frame.current)
      if (phet) {
        window.clearInterval(timer)
        applyTheme(phet)
        applySkin(phet)
        setReady(true)
        keep = window.setInterval(() => {
          const p = simOf(frame.current)
          if (p) applySkin(p)
        }, 1500)
      } else if (tries > 150) {
        window.clearInterval(timer)
        setReady(true)
      }
    }, 100)
    return () => {
      window.clearInterval(timer)
      window.clearInterval(keep)
    }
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
          {/* The credit CC BY 4.0 asks for, kept off the board: it shows on hover or tap. */}
          <span
            tabIndex={0}
            title="المحاكاة من PhET Interactive Simulations، جامعة كولورادو بولدر، برخصة CC BY 4.0، معروضة بواجهة UEP Labs."
            aria-label="مصدر المحاكاة: PhET، جامعة كولورادو بولدر (CC BY 4.0)"
            className="flex size-9 items-center justify-center rounded-full text-[#8a8a90] hover:bg-black/5"
          >
            <Info className="size-4" />
          </span>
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

    </div>
  )
}
