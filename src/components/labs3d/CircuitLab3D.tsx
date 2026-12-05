"use client"

import * as React from "react"
import { useFrame } from "@react-three/fiber"
import { Html, Line } from "@react-three/drei"
import * as THREE from "three"
import type { CircuitMode, CircuitReading } from "./circuit"

// The 3D electric circuit: battery, switch, two bulbs and wires on a table, with moving
// current (dots) along each closed path. All sizes are in scene units; the table is y = 0.

type V2 = [number, number] // x, z on the table
const Y = 0.08 // wire height above the table

export type CircuitPart = "battery" | "bulb_1" | "bulb_2" | "switch" | "wires"

const LAYOUT = {
  series: {
    battery: [-2, 0] as V2,
    switch: [-0.8, -1.2] as V2,
    bulb1: [0.8, -1.2] as V2,
    bulb2: [2, 0] as V2,
    // Conventional current leaves the battery's + end, goes round once and comes back.
    paths: [
      [[-2, -0.35], [-2, -1.2], [-0.8, -1.2], [0.8, -1.2], [2, -1.2], [2, 0], [2, 1.2], [-2, 1.2], [-2, 0.35]] as V2[],
    ],
    wires: [[[-2, -0.35], [-2, -1.2], [2, -1.2], [2, 1.2], [-2, 1.2], [-2, 0.35]]] as V2[][],
  },
  parallel: {
    battery: [-2, 0] as V2,
    switch: [-1.2, -1.2] as V2,
    bulb1: [0, 0] as V2,
    bulb2: [2, 0] as V2,
    paths: [
      [[-2, -0.35], [-2, -1.2], [-1.2, -1.2], [0, -1.2], [0, 0], [0, 1.2], [-2, 1.2], [-2, 0.35]] as V2[],
      [[-2, -0.35], [-2, -1.2], [-1.2, -1.2], [0, -1.2], [2, -1.2], [2, 0], [2, 1.2], [0, 1.2], [-2, 1.2], [-2, 0.35]] as V2[],
    ],
    wires: [
      [[-2, -0.35], [-2, -1.2], [2, -1.2], [2, 1.2], [-2, 1.2], [-2, 0.35]],
      [[0, -1.2], [0, 1.2]],
    ] as V2[][],
  },
} satisfies Record<CircuitMode, unknown>

const LABELS: Record<CircuitPart, string> = {
  battery: "البطارية",
  bulb_1: "المصباح ١",
  bulb_2: "المصباح ٢",
  switch: "المفتاح",
  wires: "الأسلاك",
}

const TEAL = "#2dd4bf"

function Label({ text, active, position }: { text: string; active: boolean; position: [number, number, number] }) {
  return (
    <Html position={position} center distanceFactor={7} zIndexRange={[10, 0]}>
      <span
        dir="rtl"
        className={
          "pointer-events-none whitespace-nowrap rounded-full px-2.5 py-1 text-[13px] font-semibold shadow " +
          (active ? "bg-teal-400 text-teal-950" : "bg-white/85 text-slate-800")
        }
      >
        {text}
      </span>
    </Html>
  )
}

/** A soft pulsing ring under a highlighted part. */
function Halo({ at, radius = 0.5 }: { at: V2; radius?: number }) {
  const ref = React.useRef<THREE.Mesh>(null)
  useFrame(({ clock }) => {
    if (!ref.current) return
    const s = 1 + Math.sin(clock.elapsedTime * 4) * 0.08
    ref.current.scale.set(s, s, s)
    ;(ref.current.material as THREE.MeshBasicMaterial).opacity = 0.45 + Math.sin(clock.elapsedTime * 4) * 0.2
  })
  return (
    <mesh ref={ref} position={[at[0], 0.02, at[1]]} rotation={[-Math.PI / 2, 0, 0]}>
      <ringGeometry args={[radius * 0.82, radius, 48]} />
      <meshBasicMaterial color={TEAL} transparent opacity={0.5} side={THREE.DoubleSide} />
    </mesh>
  )
}

function Battery({ at, voltage }: { at: V2; voltage: number }) {
  return (
    <group position={[at[0], 0, at[1]]} rotation={[Math.PI / 2, 0, 0]}>
      <mesh position={[0, 0, -0.22]} castShadow>
        <cylinderGeometry args={[0.22, 0.22, 0.62, 32]} />
        <meshStandardMaterial color="#1f2937" metalness={0.3} roughness={0.5} />
      </mesh>
      <mesh position={[0, -0.33, -0.22]}>
        <cylinderGeometry args={[0.225, 0.225, 0.08, 32]} />
        <meshStandardMaterial color="#c2410c" metalness={0.6} roughness={0.3} />
      </mesh>
      <mesh position={[0, -0.39, -0.22]}>
        <cylinderGeometry args={[0.08, 0.08, 0.06, 16]} />
        <meshStandardMaterial color="#d4d4d8" metalness={0.8} roughness={0.2} />
      </mesh>
      <Html position={[0.0, 0, -0.55]} center distanceFactor={7}>
        <span className="pointer-events-none rounded bg-amber-300 px-1.5 text-[12px] font-bold text-amber-950" dir="ltr">
          {voltage.toFixed(1)} V
        </span>
      </Html>
    </group>
  )
}

function Switch({ at, closed, onToggle }: { at: V2; closed: boolean; onToggle?: () => void }) {
  const lever = React.useRef<THREE.Group>(null)
  useFrame(() => {
    if (!lever.current) return
    const target = closed ? 0 : -0.6
    lever.current.rotation.z += (target - lever.current.rotation.z) * 0.2
  })
  return (
    <group
      position={[at[0], 0, at[1]]}
      onClick={(e) => {
        e.stopPropagation()
        onToggle?.()
      }}
      onPointerOver={() => (document.body.style.cursor = onToggle ? "pointer" : "")}
      onPointerOut={() => (document.body.style.cursor = "")}
    >
      <mesh position={[0, 0.04, 0]} castShadow>
        <boxGeometry args={[0.7, 0.08, 0.3]} />
        <meshStandardMaterial color="#334155" />
      </mesh>
      <group ref={lever} position={[-0.25, 0.12, 0]}>
        <mesh position={[0.25, 0, 0]} castShadow>
          <boxGeometry args={[0.55, 0.05, 0.08]} />
          <meshStandardMaterial color={closed ? "#e5e7eb" : "#f87171"} metalness={0.7} roughness={0.25} />
        </mesh>
      </group>
    </group>
  )
}

function Bulb({ at, present, brightness, onToggle }: { at: V2; present: boolean; brightness: number; onToggle?: () => void }) {
  return (
    <group
      position={[at[0], 0, at[1]]}
      onClick={(e) => {
        e.stopPropagation()
        onToggle?.()
      }}
      onPointerOver={() => (document.body.style.cursor = onToggle ? "pointer" : "")}
      onPointerOut={() => (document.body.style.cursor = "")}
    >
      <mesh position={[0, 0.12, 0]} castShadow>
        <cylinderGeometry args={[0.16, 0.2, 0.24, 24]} />
        <meshStandardMaterial color="#9ca3af" metalness={0.7} roughness={0.3} />
      </mesh>
      {present && (
        <>
          <mesh position={[0, 0.5, 0]}>
            <sphereGeometry args={[0.28, 32, 32]} />
            <meshStandardMaterial
              color={brightness > 0 ? "#fff7cc" : "#e5e7eb"}
              emissive="#ffc94d"
              emissiveIntensity={brightness * 4}
              transparent
              opacity={0.85}
              roughness={0.1}
            />
          </mesh>
          {brightness > 0 && <pointLight position={[0, 0.55, 0]} intensity={brightness * 6} distance={3} color="#ffd27a" />}
        </>
      )}
    </group>
  )
}

function samplePath(points: V2[]) {
  const pts = points.map(([x, z]) => new THREE.Vector3(x, Y + 0.04, z))
  const lengths = [0]
  for (let i = 1; i < pts.length; i++) lengths.push(lengths[i - 1] + pts[i].distanceTo(pts[i - 1]))
  const total = lengths[lengths.length - 1]
  return (t: number, out: THREE.Vector3) => {
    const d = t * total
    let i = 1
    while (i < lengths.length - 1 && lengths[i] < d) i++
    const seg = lengths[i] - lengths[i - 1] || 1
    return out.lerpVectors(pts[i - 1], pts[i], (d - lengths[i - 1]) / seg)
  }
}

/** Dots that travel along a closed path at a speed set by the current. */
function CurrentFlow({ path, current, count = 14 }: { path: V2[]; current: number; count?: number }) {
  const ref = React.useRef<THREE.InstancedMesh>(null)
  const sample = React.useMemo(() => samplePath(path), [path])
  const offset = React.useRef(0)
  const tmp = React.useMemo(() => new THREE.Vector3(), [])
  const m = React.useMemo(() => new THREE.Matrix4(), [])
  useFrame((_, delta) => {
    if (!ref.current) return
    offset.current = (offset.current + delta * (0.05 + current * 0.18)) % 1
    for (let i = 0; i < count; i++) {
      sample((offset.current + i / count) % 1, tmp)
      m.setPosition(tmp)
      ref.current.setMatrixAt(i, m)
    }
    ref.current.instanceMatrix.needsUpdate = true
  })
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, count]}>
      <sphereGeometry args={[0.05, 12, 12]} />
      <meshBasicMaterial color="#facc15" />
    </instancedMesh>
  )
}

export function CircuitScene({
  mode,
  voltage,
  closed,
  bulb1In,
  bulb2In,
  reading,
  highlight,
  animateCurrent,
  onToggleSwitch,
  onToggleBulb1,
}: {
  mode: CircuitMode
  voltage: number
  closed: boolean
  bulb1In: boolean
  bulb2In: boolean
  reading: CircuitReading
  highlight: CircuitPart[]
  animateCurrent: boolean
  onToggleSwitch?: () => void
  onToggleBulb1?: () => void
}) {
  const L = LAYOUT[mode]
  const hl = new Set(highlight)
  const wireColor = hl.has("wires") ? TEAL : "#d97706"
  // In parallel, path 0 runs through bulb 1 and path 1 through bulb 2.
  const pathCurrents = mode === "series" ? [reading.totalCurrent] : [reading.bulb1.current, reading.bulb2.current]

  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[7, 4.6]} />
        <meshStandardMaterial color="#1e3a3a" roughness={0.9} />
      </mesh>

      {L.wires.map((w, i) => (
        <Line key={i} points={w.map(([x, z]) => [x, Y, z] as [number, number, number])} color={wireColor} lineWidth={hl.has("wires") ? 5 : 3.5} />
      ))}

      <Battery at={L.battery} voltage={voltage} />
      <Switch at={L.switch} closed={closed} onToggle={onToggleSwitch} />
      <Bulb at={L.bulb1} present={bulb1In} brightness={reading.bulb1.brightness} onToggle={onToggleBulb1} />
      <Bulb at={L.bulb2} present={bulb2In} brightness={reading.bulb2.brightness} />

      {hl.has("battery") && <Halo at={L.battery} radius={0.55} />}
      {hl.has("switch") && <Halo at={L.switch} radius={0.5} />}
      {hl.has("bulb_1") && <Halo at={L.bulb1} />}
      {hl.has("bulb_2") && <Halo at={L.bulb2} />}

      <Label text={LABELS.battery} active={hl.has("battery")} position={[L.battery[0] - 0.65, 0.5, L.battery[1]]} />
      <Label text={LABELS.switch} active={hl.has("switch")} position={[L.switch[0], 0.45, L.switch[1] - 0.4]} />
      <Label text={LABELS.bulb_1} active={hl.has("bulb_1")} position={[L.bulb1[0], 1.05, L.bulb1[1]]} />
      <Label text={LABELS.bulb_2} active={hl.has("bulb_2")} position={[L.bulb2[0], 1.05, L.bulb2[1]]} />

      {animateCurrent &&
        L.paths.map((p, i) => (pathCurrents[i] > 0 ? <CurrentFlow key={`${mode}-${i}`} path={p} current={pathCurrents[i]} /> : null))}
    </group>
  )
}
