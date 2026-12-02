import { CircuitLabPage } from "./circuit-lab-page"

export const metadata = { title: "معمل الدوائر الكهربائية · UEP Labs" }

export default async function Page({ searchParams }: { searchParams: Promise<{ mode?: string }> }) {
  const { mode } = await searchParams
  return <CircuitLabPage mode={mode === "parallel" ? "parallel" : "series"} />
}
