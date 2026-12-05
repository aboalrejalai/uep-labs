"use client"

import * as React from "react"
import { Canvas, useThree } from "@react-three/fiber"
import { OrbitControls } from "@react-three/drei"
import { Power, Lightbulb, LightbulbOff } from "lucide-react"
import { Button } from "@/components/ui/button"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { cn } from "@/lib/utils"
import { CircuitScene, type CircuitPart } from "./CircuitLab3D"
import { MAX_VOLTAGE, readCircuit, type CircuitMode } from "./circuit"

export type CircuitControl = "switch_toggle" | "voltage_slider" | "remove_bulb"

/** Keep the whole circuit in view: move the camera back on narrow panels. */
function FitCamera() {
  const { camera, size } = useThree()
  React.useEffect(() => {
    const aspect = size.width / Math.max(1, size.height)
    const d = aspect < 0.9 ? 9.5 : aspect < 1.4 ? 7.4 : 6.1
    camera.position.set(0, d * 0.72, d * 0.69)
    camera.lookAt(0, 0, 0.2)
  }, [camera, size.width, size.height])
  return null
}

const fmt = (n: number, digits = 2) => n.toLocaleString("ar-SA", { maximumFractionDigits: digits })

/**
 * The circuit lab: an R3F canvas plus HTML controls and live readings. Used beside the board
 * (props come from the step's summon_3d) and on its own page (with a mode switch).
 */
export function CircuitLab({
  initialMode,
  highlight = [],
  animateCurrent = true,
  controls = ["switch_toggle", "voltage_slider", "remove_bulb"],
  allowModeSwitch = false,
  className,
}: {
  initialMode: CircuitMode
  highlight?: CircuitPart[]
  animateCurrent?: boolean
  controls?: CircuitControl[]
  allowModeSwitch?: boolean
  className?: string
}) {
  const [mode, setMode] = React.useState<CircuitMode>(initialMode)
  const [voltage, setVoltage] = React.useState(6)
  const [closed, setClosed] = React.useState(true)
  const [bulb1In, setBulb1In] = React.useState(true)
  const reading = readCircuit({ mode, voltage, closed, bulb1In, bulb2In: true })
  const can = (c: CircuitControl) => controls.includes(c)

  return (
    <div className={cn("relative h-full w-full", className)} data-testid="circuit-lab" data-mode={mode}>
      <Canvas shadows camera={{ position: [0, 4.4, 4.2], fov: 45 }} dpr={[1, 2]}>
        <color attach="background" args={["#0d1b1e"]} />
        <FitCamera />
        <ambientLight intensity={0.55} />
        <directionalLight position={[3, 6, 3]} intensity={1.1} castShadow />
        <CircuitScene
          mode={mode}
          voltage={voltage}
          closed={closed}
          bulb1In={bulb1In}
          bulb2In
          reading={reading}
          highlight={highlight}
          animateCurrent={animateCurrent}
          onToggleSwitch={can("switch_toggle") ? () => setClosed((c) => !c) : undefined}
          onToggleBulb1={can("remove_bulb") ? () => setBulb1In((b) => !b) : undefined}
        />
        <OrbitControls enablePan={false} minDistance={3.5} maxDistance={13} maxPolarAngle={Math.PI / 2.15} />
      </Canvas>

      {/* Readings */}
      <div className="pointer-events-none absolute start-3 top-3 flex flex-col gap-1 rounded-[10px] bg-black/55 px-3 py-2 text-xs text-white backdrop-blur" dir="rtl">
        <span className="font-semibold">{mode === "series" ? "توصيل على التوالي" : "توصيل على التوازي"}</span>
        <span>
          المقاومة الكلية: {reading.totalResistance === null ? "دائرة مفتوحة" : `${fmt(reading.totalResistance)} أوم`}
        </span>
        <span>التيار الكلي: {fmt(reading.totalCurrent)} أمبير</span>
        <span>
          المصباح ١: {fmt(reading.bulb1.current)} أ · المصباح ٢: {fmt(reading.bulb2.current)} أ
        </span>
      </div>

      {/* Controls */}
      <div className="absolute inset-x-3 bottom-3 flex flex-wrap items-center justify-center gap-2 rounded-xl bg-white/90 p-2 shadow-[var(--soft-shadow-e3)] backdrop-blur" dir="rtl">
        {allowModeSwitch && (
          <ToggleGroup type="single" variant="outline" size="sm" value={mode} onValueChange={(v) => v && setMode(v as CircuitMode)}>
            <ToggleGroupItem value="series">توالي</ToggleGroupItem>
            <ToggleGroupItem value="parallel">توازي</ToggleGroupItem>
          </ToggleGroup>
        )}
        {can("switch_toggle") && (
          <Button size="sm" variant={closed ? "default" : "outline"} onClick={() => setClosed((c) => !c)} aria-pressed={closed}>
            <Power /> {closed ? "المفتاح مغلق" : "المفتاح مفتوح"}
          </Button>
        )}
        {can("remove_bulb") && (
          <Button size="sm" variant="outline" onClick={() => setBulb1In((b) => !b)}>
            {bulb1In ? <LightbulbOff /> : <Lightbulb />} {bulb1In ? "فكّ المصباح ١" : "ركّب المصباح ١"}
          </Button>
        )}
        {can("voltage_slider") && (
          <label className="flex items-center gap-2 text-sm">
            الجهد
            <input
              type="range"
              min={1.5}
              max={MAX_VOLTAGE}
              step={1.5}
              value={voltage}
              onChange={(e) => setVoltage(Number(e.target.value))}
              className="w-28 accent-[var(--primary)]"
              aria-label="جهد البطارية"
            />
            <span dir="ltr" className="w-12 tabular-nums">
              {voltage.toFixed(1)} V
            </span>
          </label>
        )}
      </div>
    </div>
  )
}
