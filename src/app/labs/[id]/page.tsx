import { notFound } from "next/navigation"
import { getLab } from "@/lib/labs/catalog"
import { LabViewer } from "@/components/labs/LabViewer"

export default async function LabPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const lab = getLab(id)
  if (!lab) notFound()
  return <LabViewer lab={lab} />
}
