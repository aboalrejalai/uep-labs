"use client"

import dynamic from "next/dynamic"

// Three.js only runs in the browser, and it is heavy: load the lab on demand.
export const LazyCircuitLab = dynamic(() => import("./LabStage").then((m) => m.CircuitLab), {
  ssr: false,
  loading: () => (
    <div className="flex h-full items-center justify-center bg-[#0d1b1e] text-sm text-teal-100">يجهّز المعمل…</div>
  ),
})
