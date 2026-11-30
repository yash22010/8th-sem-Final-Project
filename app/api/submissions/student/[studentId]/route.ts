import { NextResponse } from "next/server"
import { getStudentSubmissionsFromStore } from "@/lib/server/store"

export async function GET(_request: Request, context: { params: Promise<{ studentId: string }> }) {
  const { studentId } = await context.params
  const parsedStudentId = Number(studentId)
  if (!Number.isFinite(parsedStudentId) || parsedStudentId <= 0) {
    return NextResponse.json({ error: "Invalid student id" }, { status: 400 })
  }

  const submissions = await getStudentSubmissionsFromStore(parsedStudentId)
  return NextResponse.json({ submissions })
}
