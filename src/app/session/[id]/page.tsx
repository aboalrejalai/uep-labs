import { notFound } from "next/navigation"
import { getLesson } from "@/lib/lessons"
import { BoardApp } from "@/components/board/BoardApp"

export default async function SessionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const lesson = await getLesson(id)
  if (!lesson) notFound()
  return <BoardApp initialLesson={lesson} initialId={id} />
}
