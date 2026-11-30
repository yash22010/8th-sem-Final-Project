import { NextResponse } from "next/server"
import { getExamByIdFromStore, getSubmissionsByExamFromStore } from "@/lib/server/store"

export async function GET(_request: Request, context: { params: Promise<{ examId: string }> }) {
  const { examId } = await context.params

  if (!examId) {
    return NextResponse.json({ error: "Exam id is required" }, { status: 400 })
  }

  const exam = await getExamByIdFromStore(examId)
  if (!exam) {
    return NextResponse.json({ error: "Exam not found" }, { status: 404 })
  }

  const submissions = await getSubmissionsByExamFromStore(examId)
  return NextResponse.json({ submissions })
}
