"use client"

import type { PlacedAction } from "@/lib/layoutEngine"
import { ArabicRevealText } from "./ArabicRevealText"
import { GraphSketch } from "./GraphSketch"
import { CircuitSketch } from "./CircuitSketch"
import { BoardIcon } from "./BoardIcon"
import { FILL, INK, TONE } from "./ink"
import { MathBlock } from "./MathBlock"
import { RoughCanvas } from "./RoughCanvas"

export type ItemTiming = { delayMs: number; durationMs: number; animate: boolean }

function seedOf(key: string) {
  let h = 7
  for (const c of key) h = (h * 31 + c.charCodeAt(0)) % 100000
  return h + 1
}

/** One board action, drawn inside its box from a fixed SVG template. `x` is from the right edge (RTL). */
export function BoardItem({ item, timing }: { item: PlacedAction; timing: ItemTiming }) {
  const { action, box, key, connectorAbove } = item
  const { delayMs, durationMs, animate } = timing
  const seed = seedOf(key)
  // Within a slot: the connector first, then the shape, then the writing.
  const part = (from: number, to: number) => ({ delayMs: delayMs + Math.round(durationMs * from), durationMs: Math.max(120, Math.round(durationMs * (to - from))) })

  let body: React.ReactNode
  switch (action.type) {
    case "heading": {
      const text = part(0, 0.72)
      const line = part(0.74, 1)
      body = (
        <div className="flex flex-col items-start pt-2">
          <ArabicRevealText text={action.text} {...text} animate={animate} className="text-[34px] leading-[48px] md:text-[40px] md:leading-[52px]" />
          <RoughCanvas
            shape="underline"
            width={Math.min(box.w, Math.max(160, action.text.length * 17))}
            height={16}
            color={INK.purple}
            strokeWidth={4}
            roughness={1.2}
            seed={seed}
            {...line}
            animate={animate}
            className="pointer-events-none -mt-1 block overflow-visible"
          />
        </div>
      )
      break
    }
    case "text":
      body = <ArabicRevealText text={action.text} delayMs={delayMs} durationMs={durationMs} animate={animate} className="pt-1 text-[22px] leading-[36px]" />
      break
    case "bubble": {
      const shape = part(0.1, 0.35)
      const text = part(0.3, 1)
      body = (
        <div className="relative flex h-full w-full items-center justify-center px-9">
          <RoughCanvas shape="ellipse" width={box.w} height={box.h} color={INK.main} fill={FILL[action.color ?? "yellow"].strong} strokeWidth={2} seed={seed} {...shape} animate={animate} />
          <ArabicRevealText text={action.text} {...text} animate={animate} className="text-center text-[22px] leading-[32px]" />
        </div>
      )
      break
    }
    case "box": {
      const shape = part(0.1, 0.35)
      const title = part(0.3, action.sub ? 0.7 : 1)
      const sub = part(0.7, 1)
      body = (
        <div className="relative flex h-full w-full flex-col items-center justify-center px-5 text-center">
          <RoughCanvas shape="frame" width={box.w} height={box.h} color={INK.main} fill={action.color ? FILL[action.color].soft : "#ffffff"} strokeWidth={2} seed={seed} {...shape} animate={animate} />
          <ArabicRevealText text={action.text} {...title} animate={animate} className="text-[22px] leading-[32px]" />
          {action.sub && (
            <ArabicRevealText text={action.sub} {...sub} animate={animate} className="text-[17px] leading-[26px] font-semibold" />
          )}
        </div>
      )
      break
    }
    case "graph": {
      const graphH = Math.round(box.w * 0.62)
      const cap = part(0.85, 1)
      body = (
        <div className="flex flex-col items-center">
          <GraphSketch action={action} width={box.w} height={graphH} seed={seed} {...part(0, 0.88)} animate={animate} />
          {action.caption && (
            <ArabicRevealText text={action.caption} {...cap} animate={animate} pen={false} className="mt-2 text-center text-[17px] leading-[26px] font-semibold" />
          )}
        </div>
      )
      break
    }
    case "badge_pair":
      body = (
        <div className="flex h-full flex-wrap items-center justify-center gap-3">
          {action.items.map((t, i) => {
            const half = Math.round(durationMs / 2)
            const d = delayMs + i * half
            const w = Math.min(box.w, Math.max(160, t.length * 14 + 64))
            return (
              <span key={i} className="relative inline-flex h-14 items-center justify-center px-6" style={{ width: w }}>
                <RoughCanvas shape="ellipse" width={w} height={56} color={INK.main} fill={i === 0 ? INK.yellow : INK.yellowSoft} seed={seed + i} delayMs={d} durationMs={Math.round(half * 0.35)} animate={animate} />
                <ArabicRevealText text={t} delayMs={d + Math.round(half * 0.3)} durationMs={Math.round(half * 0.65)} animate={animate} className="text-center text-xl" />
              </span>
            )
          })}
        </div>
      )
      break
    case "formula":
      body = (
        <div className="flex h-full items-center justify-center">
          <MathBlock latex={action.latex} delayMs={delayMs} durationMs={durationMs} animate={animate} className="text-[color:#1d1d1f]" />
        </div>
      )
      break
    case "note": {
      const color = TONE[action.tone]
      body = (
        <>
          <RoughCanvas shape="frame" width={box.w} height={box.h} color={color} seed={seed} {...part(0, 0.25)} animate={animate} />
          <div className="relative px-5 py-4" style={{ color }}>
            <ArabicRevealText text={action.text} {...part(0.22, 1)} animate={animate} className="text-[20px] leading-[34px]" />
          </div>
        </>
      )
      break
    }
    case "icon":
      body = (
        <div className="flex h-full flex-col items-center justify-start gap-1 pt-1">
          <span className={animate ? "anim-pop" : undefined} style={animate ? { animationDelay: `${delayMs}ms`, animationDuration: `${Math.round(durationMs * 0.45)}ms` } : undefined}>
            <BoardIcon name={action.name} size={84} />
          </span>
          {action.label && <ArabicRevealText text={action.label} {...part(0.45, 1)} animate={animate} className="text-center text-xl" />}
        </div>
      )
      break
    case "list": {
      const each = 1 / action.items.length
      body = (
        <ul className="flex flex-col gap-2.5 pt-1">
          {action.items.map((t, i) => {
            const p = part(i * each, (i + 1) * each)
            const mark = action.style === "number" ? String(i + 1).replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[Number(d)]) : action.style === "check" ? "✓" : "•"
            return (
              <li key={i} className="flex items-start gap-3">
                <span
                  className={`font-board mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full text-lg ${animate ? "anim-pop" : ""}`}
                  style={{
                    background: action.style === "check" ? FILL.green.strong : FILL.yellow.strong,
                    ...(animate ? { animationDelay: `${p.delayMs}ms`, animationDuration: `${Math.round(p.durationMs * 0.3)}ms` } : {}),
                  }}
                >
                  {mark}
                </span>
                <ArabicRevealText text={t} delayMs={p.delayMs + Math.round(p.durationMs * 0.2)} durationMs={Math.round(p.durationMs * 0.8)} animate={animate} className="text-[21px] leading-[34px]" />
              </li>
            )
          })}
        </ul>
      )
      break
    }
    case "circuit": {
      body = (
        <div className="flex flex-col items-center gap-1">
          <CircuitSketch action={action} width={box.w} seed={seed} {...part(0, 0.85)} animate={animate} />
          {action.caption && <ArabicRevealText text={action.caption} {...part(0.85, 1)} animate={animate} className="text-center text-[18px] leading-[28px] font-semibold" />}
        </div>
      )
      break
    }
    case "image": {
      if (action.kind === "clipart") {
        // An open-licence drawing (Iconify): no frame, like a sticker on the board.
        body = (
          <figure className="flex flex-col items-center gap-1">
            {action.src && (
              // eslint-disable-next-line @next/next/no-img-element -- saved with the lesson under public/lesson-media
              <img
                src={action.src}
                alt={action.caption ?? action.query}
                title={action.credit}
                className={`object-contain ${animate ? "anim-pop" : ""}`}
                style={{ width: box.w * 0.8, height: box.w * 0.8, ...(animate ? { animationDelay: `${delayMs}ms`, animationDuration: `${Math.round(durationMs * 0.4)}ms` } : {}) }}
              />
            )}
            {action.caption && <ArabicRevealText text={action.caption} {...part(0.45, 1)} animate={animate} className="text-center text-[18px] leading-[28px] font-semibold" />}
          </figure>
        )
        break
      }
      const imgH = Math.round(box.w * (action.kind === "book_cover" ? 1.5 : action.kind === "diagram" ? 0.75 : 0.66))
      body = (
        <figure className="flex flex-col items-center gap-2">
          <div
            className={`relative overflow-hidden rounded-xl border-[3px] border-[#1d1d1f] bg-white shadow-[4px_5px_0_rgba(0,0,0,0.85)] ${animate ? "anim-pop" : ""}`}
            style={{ width: box.w, height: imgH, rotate: action.kind === "book_cover" ? "-2deg" : action.kind === "diagram" ? "0deg" : "1deg", ...(animate ? { animationDelay: `${delayMs}ms`, animationDuration: `${Math.round(durationMs * 0.4)}ms` } : {}) }}
          >
            {action.src ? (
              // eslint-disable-next-line @next/next/no-img-element -- saved with the lesson under public/lesson-media
              <img src={action.src} alt={action.caption ?? action.query} className={`size-full ${action.kind === "diagram" ? "object-contain p-2" : "object-cover"}`} title={action.credit} />
            ) : (
              <div className="flex size-full items-center justify-center bg-[#fff6d1]">
                <BoardIcon name={action.kind === "book_cover" ? "closed-book" : "camera"} size={72} />
              </div>
            )}
          </div>
          {action.caption && <ArabicRevealText text={action.caption} {...part(0.45, 1)} animate={animate} className="text-center text-[18px] leading-[28px] font-semibold" />}
        </figure>
      )
      break
    }
  }

  return (
    <div data-board-item={key} className="absolute" style={{ right: box.x, top: box.y, width: box.w, height: box.h, color: INK.main }}>
      {connectorAbove > 0 && (
        <div className="pointer-events-none absolute right-1/2 translate-x-1/2" style={{ top: -connectorAbove, width: 24, height: connectorAbove }}>
        <RoughCanvas
          shape="connector"
          width={24}
          height={connectorAbove}
          color={INK.main}
          strokeWidth={2}
          seed={seed + 11}
          {...part(0, 0.12)}
          animate={animate}
          className="block overflow-visible"
        />
        </div>
      )}
      {body}
    </div>
  )
}
