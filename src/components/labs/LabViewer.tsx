"use client"

import Link from "next/link"
import { Info, X } from "lucide-react"
import { type Lab, GRADE_LABELS, SUBJECTS, labIcon } from "@/lib/labs/catalog"
import { LabFrame } from "./LabFrame"

/** A lab on its own, full screen like the board: X goes back to the library. */
export function LabViewer({ lab }: { lab: Lab }) {
  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-[#ffffff]" dir="rtl">
      <header className="flex items-center gap-3 px-4 py-3">
        {/* eslint-disable-next-line @next/next/no-img-element -- local SVG icon */}
        <img src={labIcon(lab.id)} alt="" className="size-10" />
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-lg font-bold">{lab.title}</h1>
          <p className="truncate text-sm text-[#55555c]">
            {SUBJECTS[lab.subject].title} · {GRADE_LABELS[lab.gradeLevel]} · {lab.description}
          </p>
        </div>
        <span
          tabIndex={0}
          title="المحاكاة من PhET Interactive Simulations، جامعة كولورادو بولدر، برخصة CC BY 4.0، معروضة بواجهة UEP Labs."
          aria-label="مصدر المحاكاة: PhET، جامعة كولورادو بولدر (CC BY 4.0)"
          className="flex size-11 items-center justify-center rounded-full text-[#8a8a90] hover:bg-black/5"
        >
          <Info className="size-5" />
        </span>
        <Link href="/labs" aria-label="إغلاق المعمل" className="flex size-11 items-center justify-center rounded-full border border-black/10 bg-white shadow-sm hover:bg-white/80">
          <X className="size-5" />
        </Link>
      </header>
      <div className="mx-3 mb-3 min-h-0 flex-1 overflow-hidden rounded-2xl border border-black/10 shadow-[0_10px_30px_rgba(0,0,0,0.12)]">
        <LabFrame lab={lab} />
      </div>
    </div>
  )
}
