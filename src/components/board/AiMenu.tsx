"use client"

import * as React from "react"
import { AudioLines, Brain, Sparkles } from "lucide-react"
import { EFFORTS, GOOGLE_VOICES, LESSON_MODELS, VOICE_PROVIDERS, type AiSettings } from "@/lib/ai-options"
import {
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
} from "@/components/ui/dropdown-menu"

type Status = { google: { ready: boolean }; humain: { ready: boolean; voices: { id: string; label: string; dialect?: string; gender?: string }[]; error?: string } }

const DIALECT: Record<string, string> = { ars: "سعودي", apc: "شامي", ary: "مغربي", arz: "مصري" }
const GENDER: Record<string, string> = { male: "رجالي", female: "نسائي" }

/** Account menu items for the lesson model, thinking effort and voice. Keys stay on the server. */
export function AiMenu({ ai, onChange }: { ai: AiSettings; onChange: (ai: AiSettings) => void }) {
  const [status, setStatus] = React.useState<Status | null>(null)

  React.useEffect(() => {
    fetch("/api/voices")
      .then((r) => r.json())
      .then(setStatus)
      .catch(() => setStatus(null))
  }, [])

  const set = (patch: Partial<AiSettings>) => onChange({ ...ai, ...patch })
  const model = LESSON_MODELS.find((m) => m.id === ai.model)
  const missing = (ready?: boolean) => (status && !ready ? " · المفتاح ناقص" : "")

  return (
    <>
      <DropdownMenuSub>
        <DropdownMenuSubTrigger>
          <Sparkles /> النموذج: {model?.label}
        </DropdownMenuSubTrigger>
        <DropdownMenuSubContent className="w-64">
          <DropdownMenuRadioGroup value={ai.model} onValueChange={(v) => set({ model: v as AiSettings["model"] })}>
            {LESSON_MODELS.map((m) => (
              <DropdownMenuRadioItem key={m.id} value={m.id} dir="ltr" className="justify-between">
                <span>{m.label}</span>
                {m.note && <span className="text-xs text-muted-foreground">{m.note}</span>}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
          {status && !status.google.ready && <p className="px-2 py-1.5 text-xs text-red-600">مفتاح Gemini ناقص في ‎.env.local‎</p>}
        </DropdownMenuSubContent>
      </DropdownMenuSub>

      <DropdownMenuSub>
        <DropdownMenuSubTrigger>
          <Brain /> عمق التفكير: {EFFORTS.find((e) => e.id === ai.effort)?.label}
        </DropdownMenuSubTrigger>
        <DropdownMenuSubContent className="w-52">
          <DropdownMenuRadioGroup value={ai.effort} onValueChange={(v) => set({ effort: v as AiSettings["effort"] })}>
            {EFFORTS.map((e) => (
              <DropdownMenuRadioItem key={e.id} value={e.id} className="justify-between">
                <span>{e.label}</span>
                {e.note && <span className="text-xs text-muted-foreground">{e.note}</span>}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuSubContent>
      </DropdownMenuSub>

      <DropdownMenuSub>
        <DropdownMenuSubTrigger>
          <AudioLines /> الصوت: {ai.voiceProvider === "humain" ? "HUMAIN" : "Google"}
        </DropdownMenuSubTrigger>
        <DropdownMenuSubContent className="max-h-[70dvh] w-64 overflow-y-auto">
          <DropdownMenuLabel className="text-xs font-normal text-muted-foreground">مصدر الصوت</DropdownMenuLabel>
          <DropdownMenuRadioGroup value={ai.voiceProvider} onValueChange={(v) => set({ voiceProvider: v as AiSettings["voiceProvider"] })}>
            {VOICE_PROVIDERS.map((p) => (
              <DropdownMenuRadioItem key={p.id} value={p.id}>
                {p.label}
                <span className="text-xs text-red-600">{missing(p.id === "google" ? status?.google.ready : status?.humain.ready)}</span>
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
          <DropdownMenuSeparator />
          <DropdownMenuLabel className="text-xs font-normal text-muted-foreground">الصوت</DropdownMenuLabel>
          {ai.voiceProvider === "google" ? (
            <DropdownMenuRadioGroup value={ai.googleVoice} onValueChange={(v) => set({ googleVoice: v as AiSettings["googleVoice"] })}>
              {GOOGLE_VOICES.map((v) => (
                <DropdownMenuRadioItem key={v.id} value={v.id}>
                  {v.label}
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
          ) : (
            <DropdownMenuRadioGroup value={ai.humainVoice} onValueChange={(v) => set({ humainVoice: v })}>
              <DropdownMenuRadioItem value="">الصوت الافتراضي</DropdownMenuRadioItem>
              {status?.humain.voices.map((v) => (
                <DropdownMenuRadioItem key={v.id} value={v.id}>
                  {v.label.replace(/^mul_/, "")}
                  <span className="text-xs text-muted-foreground">
                    {[v.dialect && (DIALECT[v.dialect] ?? v.dialect), v.gender && GENDER[v.gender]].filter(Boolean).join(" · ")}
                  </span>
                </DropdownMenuRadioItem>
              ))}
              {status?.humain.error && <p className="px-2 py-1.5 text-xs text-red-600">{status.humain.error}</p>}
            </DropdownMenuRadioGroup>
          )}
        </DropdownMenuSubContent>
      </DropdownMenuSub>
    </>
  )
}
