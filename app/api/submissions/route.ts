import { NextResponse } from "next/server"
import {
  getAllSubmissionsFromStore,
  getExamByIdFromStore,
  gradeSubmission,
  getStudentPayload,
  normalizeProctoringEvents,
  saveSubmissionInStore,
} from "@/lib/server/store"
import type { StoredSubmissionAnswer } from "@/lib/server/types"

export async function GET() {
  const submissions = await getAllSubmissionsFromStore()
  return NextResponse.json({ submissions })
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      examId?: string
      studentId?: number | string
      answers?: StoredSubmissionAnswer[]
      proctoringEvents?: unknown
      score?: number
    }

    const examId = body.examId
    const studentIdRaw = body.studentId
    const studentId = typeof studentIdRaw === "string" ? Number(studentIdRaw) : studentIdRaw
    const answers = Array.isArray(body.answers) ? body.answers : []

    if (!examId || !studentId || !Number.isFinite(studentId)) {
      return NextResponse.json({ error: "Invalid submission payload" }, { status: 400 })
    }

    const exam = await getExamByIdFromStore(examId)
    if (!exam) {
      return NextResponse.json({ error: "Exam not found" }, { status: 404 })
    }

    try {
      const student = await getStudentPayload(studentId)
      if (student.status !== "active") {
        return NextResponse.json({ error: "Student account is inactive" }, { status: 403 })
      }
    } catch {
      return NextResponse.json({ error: "Student not found" }, { status: 404 })
    }

    const graded = gradeSubmission(exam, answers)
    const submission = {
      examId,
      studentId,
      answers,
      score: graded.score,
      submittedAt: Date.now(),
      proctoringEvents: normalizeProctoringEvents(body.proctoringEvents),
    }

    const saved = await saveSubmissionInStore(submission)
    return NextResponse.json({ submission: saved }, { status: 201 })
  } catch {
    return NextResponse.json({ error: "Unable to save submission" }, { status: 500 })
  }
}
