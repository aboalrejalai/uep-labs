import { notFound } from "next/navigation"
import { getLesson } from "@/lib/lessons"
import { SessionPlayer } from "@/components/whiteboard/SessionPlayer"

export default async function SessionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const lesson = await getLesson(id)
  if (!lesson) notFound()
  return <SessionPlayer lesson={lesson} />
}
