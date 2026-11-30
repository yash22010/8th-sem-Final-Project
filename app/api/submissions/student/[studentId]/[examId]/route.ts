import { NextResponse } from "next/server"
import { getStudentSubmissionFromStore } from "@/lib/server/store"

export async function GET(
  _request: Request,
  context: { params: Promise<{ studentId: string; examId: string }> }
) {
  const { studentId, examId } = await context.params
  const parsedStudentId = Number(studentId)

  if (!Number.isFinite(parsedStudentId) || parsedStudentId <= 0) {
    return NextResponse.json({ error: "Invalid student id" }, { status: 400 })
  }

  const submission = await getStudentSubmissionFromStore(parsedStudentId, examId)
  if (!submission) {
    return NextResponse.json({ submission: null }, { status: 200 })
  }

  return NextResponse.json({ submission })
}
