"use client"

import type { PlacedAction } from "@/lib/layoutEngine"
import { ICONS } from "@/lib/icons"
import { ArabicRevealText } from "./ArabicRevealText"
import { MathBlock } from "./MathBlock"
import { RoughCanvas } from "./RoughCanvas"

// Board ink colours, from the Takwin ladder plus a red and a green marker.
const INK = { main: "#0b3f3f", teal: "#037272", red: "#c2272d", green: "#15803d", blue: "#1d4ed8" }
const TONE = { warning: INK.red, success: INK.green, info: INK.blue } as const

export type ItemTiming = { delayMs: number; durationMs: number; animate: boolean }

function seedOf(key: string) {
  let h = 7
  for (const c of key) h = (h * 31 + c.charCodeAt(0)) % 100000
  return h + 1
}

/** One board action, drawn inside its box. `x` is from the right edge (RTL). */
export function BoardItem({ item, timing }: { item: PlacedAction; timing: ItemTiming }) {
  const { action, box, key } = item
  const { delayMs, durationMs, animate } = timing
  const seed = seedOf(key)
  // Text writes during most of the slot; its frame or underline follows at the end.
  const textMs = Math.round(durationMs * 0.75)
  const strokeDelay = delayMs + textMs
  const strokeMs = Math.max(150, durationMs - textMs)

  let body: React.ReactNode
  switch (action.type) {
    case "heading":
      body = (
        <>
          <ArabicRevealText
            text={action.text}
            delayMs={delayMs}
            durationMs={textMs}
            animate={animate}
            className="text-3xl leading-[46px] font-bold"
          />
          <RoughCanvas shape="underline" width={box.w} height={14} color={INK.teal} seed={seed} delayMs={strokeDelay} durationMs={strokeMs} animate={animate} className="pointer-events-none block overflow-visible" />
        </>
      )
      break
    case "text":
      body = <ArabicRevealText text={action.text} delayMs={delayMs} durationMs={durationMs} animate={animate} className="pt-2 text-[22px] leading-[34px]" />
      break
    case "badge_pair":
      body = (
        <div className="flex h-full flex-wrap items-center gap-3">
          {action.items.map((t, i) => {
            const half = Math.round(durationMs / 2)
            const d = delayMs + i * half
            const w = Math.max(150, t.length * 13 + 56)
            return (
              <span key={i} className="relative inline-flex h-12 items-center justify-center" style={{ width: w }}>
                <RoughCanvas shape="ellipse" width={w} height={48} color={i === 0 ? INK.teal : INK.blue} seed={seed + i} delayMs={d} durationMs={Math.round(half * 0.4)} animate={animate} />
                <ArabicRevealText text={t} delayMs={d + Math.round(half * 0.3)} durationMs={Math.round(half * 0.65)} animate={animate} className="relative text-center text-xl" />
              </span>
            )
          })}
        </div>
      )
      break
    case "formula":
      body = (
        <div className="flex h-full items-center justify-center">
          <MathBlock latex={action.latex} delayMs={delayMs} durationMs={durationMs} animate={animate} className="text-[color:var(--tk-800)]" />
        </div>
      )
      break
    case "note": {
      const color = TONE[action.tone]
      body = (
        <>
          <RoughCanvas shape="frame" width={box.w} height={box.h} color={color} seed={seed} delayMs={delayMs} durationMs={Math.round(durationMs * 0.3)} animate={animate} />
          <div className="relative px-4 py-3.5" style={{ color }}>
            <ArabicRevealText text={action.text} delayMs={delayMs + Math.round(durationMs * 0.25)} durationMs={Math.round(durationMs * 0.75)} animate={animate} className="text-[22px] leading-[34px]" />
          </div>
        </>
      )
      break
    }
    case "icon": {
      const Icon = ICONS[action.name]
      body = (
        <div className="flex h-full flex-col items-center justify-start gap-1 pt-1">
          <span
            className={animate ? "anim-pop" : undefined}
            style={animate ? { animationDelay: `${delayMs}ms`, animationDuration: `${Math.round(durationMs * 0.5)}ms` } : undefined}
          >
            <Icon className="size-20" strokeWidth={1.6} color={INK.main} />
          </span>
          {action.label && (
            <ArabicRevealText text={action.label} delayMs={delayMs + Math.round(durationMs * 0.5)} durationMs={Math.round(durationMs * 0.5)} animate={animate} className="text-center text-xl" />
          )}
        </div>
      )
      break
    }
  }

  return (
    <div
      data-board-item={key}
      className="absolute"
      style={{ right: box.x, top: box.y, width: box.w, height: box.h, color: INK.main }}
    >
      {body}
    </div>
  )
}
