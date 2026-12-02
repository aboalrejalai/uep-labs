"use client"

import * as React from "react"
import Link from "next/link"
import { Search } from "lucide-react"
import { GRADE_LABELS, LABS, SUBJECTS, type LabSubject, labIcon } from "@/lib/labs/catalog"
import { cn } from "@/lib/utils"

const ALL = "all" as const

/** The lab library: 122 ready simulations, filtered by subject and searched by name or topic. */
export function LabLibrary() {
  const [subject, setSubject] = React.useState<LabSubject | typeof ALL>(ALL)
  const [q, setQ] = React.useState("")
  const query = q.trim().toLowerCase()
  const labs = LABS.filter(
    (l) =>
      (subject === ALL || l.subject === subject) &&
      (!query || [l.title, l.titleEn, l.description, ...l.topics].some((t) => t.toLowerCase().includes(query)))
  )

  return (
    <section className="flex flex-col gap-5">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-bold">المعامل الافتراضية</h1>
        <p className="text-muted-foreground">{LABS.length} تجربة تفاعلية جاهزة في الفيزياء والكيمياء والأحياء والرياضيات وعلوم الأرض.</p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <label className="flex h-10 min-w-60 flex-1 items-center gap-2 rounded-full border bg-card px-4 focus-within:ring-2 focus-within:ring-primary/30">
          <Search className="size-4 text-muted-foreground" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="ابحث عن تجربة أو موضوع…" className="h-full flex-1 bg-transparent text-sm outline-none" />
        </label>
        {([ALL, ...Object.keys(SUBJECTS)] as (LabSubject | typeof ALL)[]).map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setSubject(s)}
            className={cn(
              "h-10 rounded-full border px-4 text-sm font-medium transition",
              subject === s ? "border-transparent bg-[#1d1d1f] text-white" : "bg-card hover:bg-muted"
            )}
          >
            {s === ALL ? "الكل" : SUBJECTS[s].title}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {labs.map((l) => (
          <Link key={l.id} href={`/labs/${l.id}`} className="group flex gap-3 rounded-xl border bg-card p-3 transition hover:border-primary/40 hover:shadow-[var(--soft-shadow-e2)]">
            {/* eslint-disable-next-line @next/next/no-img-element -- local SVG icon */}
            <img src={labIcon(l.id)} alt="" className="size-14 shrink-0 transition group-hover:scale-105" />
            <div className="flex min-w-0 flex-col gap-1">
              <span className="font-semibold leading-6">{l.title}</span>
              <span className="line-clamp-2 text-xs leading-5 text-muted-foreground">{l.description}</span>
              <span className="text-[11px] font-medium" style={{ color: SUBJECTS[l.subject].color }}>
                {SUBJECTS[l.subject].title} · {GRADE_LABELS[l.gradeLevel]}
              </span>
            </div>
          </Link>
        ))}
        {!labs.length && <p className="col-span-full py-10 text-center text-muted-foreground">ما لقينا تجربة بهذا الاسم.</p>}
      </div>
    </section>
  )
}
