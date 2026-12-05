import { NextResponse } from "next/server"
import { listCachedLessons } from "@/lib/cache"

// The lessons saved on this machine, for the sidebar's «دروسي».
export async function GET() {
  return NextResponse.json({ lessons: await listCachedLessons() })
}
