import Link from "next/link"
import { Atom, BookOpen, PenLine, Presentation } from "lucide-react"

// Home: one clear way in. The board itself is a full-screen app at /board.
export default function HomePage() {
  return (
    <section className="flex min-h-[70dvh] flex-col items-center justify-center gap-8 py-8 text-center">
      <div className="flex max-w-2xl flex-col gap-3">
        <h1 className="text-4xl font-bold md:text-5xl">
          اسأل، و<span className="text-gradient">السبورة تشرح</span>
        </h1>
        <p className="text-lg text-muted-foreground">اسأل عن أي شيء: درس، كتاب، مهارة أو فكرة. اكتب أو تكلّم أو صوّر صفحة، وتنكتب السبورة معك وأنت تسمع الشرح.</p>
      </div>
      <Link
        href="/board"
        className="flex items-center gap-3 rounded-full bg-[#1d1d1f] px-8 py-4 text-lg font-semibold text-white shadow-[0_10px_30px_rgba(0,0,0,0.2)] transition hover:bg-black"
      >
        <PenLine className="size-5" /> افتح السبورة
      </Link>
      <div className="flex flex-wrap items-center justify-center gap-3 text-sm">
        <Link href="/session/demo" className="flex items-center gap-2 rounded-full border bg-card px-5 py-2.5 font-medium transition hover:bg-muted">
          <Presentation className="size-4 text-primary" /> درس تجريبي: الدوائر
        </Link>
        <Link href="/session/money" className="flex items-center gap-2 rounded-full border bg-card px-5 py-2.5 font-medium transition hover:bg-muted">
          <BookOpen className="size-4 text-primary" /> درس تجريبي: سيكولوجية المال
        </Link>
        <Link href="/labs" className="flex items-center gap-2 rounded-full border bg-card px-5 py-2.5 font-medium transition hover:bg-muted">
          <Atom className="size-4 text-primary" /> المعامل الافتراضية (122 تجربة)
        </Link>
      </div>
    </section>
  )
}
