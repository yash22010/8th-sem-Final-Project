import { NextResponse } from "next/server"
import { createExamInStore, getAllExamsFromStore, toFrontendExam, validateExamPayload } from "@/lib/server/store"
import type { StoredExam } from "@/lib/server/types"

export async function GET() {
  const exams = await getAllExamsFromStore()
  return NextResponse.json({ exams: exams.map(toFrontendExam) })
}

export async function POST(request: Request) {
  try {
    const payload = (await request.json()) as StoredExam
    const validationError = validateExamPayload(payload)
    if (validationError) return NextResponse.json({ error: validationError }, { status: 400 })

    const created = await createExamInStore(payload)
    return NextResponse.json({ exam: toFrontendExam(created) }, { status: 201 })
  } catch (error) {
    if (error instanceof Error && error.message.includes("already exists")) {
      return NextResponse.json({ error: error.message }, { status: 409 })
    }

    return NextResponse.json({ error: "Unable to create exam" }, { status: 500 })
  }
}
