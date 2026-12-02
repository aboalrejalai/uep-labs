"use client"

import { LazyCircuitLab } from "@/components/labs3d/LazyCircuitLab"
import type { CircuitMode } from "@/components/labs3d/circuit"

export function CircuitLabPage({ mode }: { mode: CircuitMode }) {
  return (
    <section className="flex flex-col gap-3">
      <div>
        <h1 className="text-xl font-semibold">معمل الدوائر الكهربائية</h1>
        <p className="text-sm text-muted-foreground">
          بدّل بين التوالي والتوازي، افتح المفتاح، غيّر الجهد، وفكّ المصباح الأول وشوف وش يصير للثاني.
        </p>
      </div>
      <div className="h-[70dvh] min-h-[420px] overflow-hidden rounded-xl border">
        <LazyCircuitLab key={mode} initialMode={mode} allowModeSwitch highlight={[]} />
      </div>
    </section>
  )
}
