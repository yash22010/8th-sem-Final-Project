import { NextResponse } from "next/server"
import { deleteCustomExamFromStore, getExamByIdFromStore, toFrontendExam, updateCustomExamInStore, validateExamPayload } from "@/lib/server/store"
import type { StoredExam } from "@/lib/server/types"

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params
  const exam = await getExamByIdFromStore(id)
  if (!exam) {
    return NextResponse.json({ error: "Exam not found" }, { status: 404 })
  }
  return NextResponse.json({ exam: toFrontendExam(exam) })
}

export async function DELETE(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params
  const deleted = await deleteCustomExamFromStore(id)
  if (!deleted) {
    return NextResponse.json({ error: "Exam not found" }, { status: 404 })
  }
  return NextResponse.json({ ok: true })
}

export async function PUT(request: Request, context: { params: Promise<{ id: string }> }) {
  let payload: StoredExam

  try {
    payload = (await request.json()) as StoredExam
  } catch {
    return NextResponse.json({ error: "Request body must be valid JSON" }, { status: 400 })
  }

  try {
    const { id } = await context.params
    if (!payload?.id || payload.id !== id) return NextResponse.json({ error: "Exam id does not match route" }, { status: 400 })
    const validationError = validateExamPayload(payload)
    if (validationError) return NextResponse.json({ error: validationError }, { status: 400 })

    const updated = await updateCustomExamInStore(id, payload)
    if (!updated) {
      return NextResponse.json({ error: "Exam not found" }, { status: 404 })
    }

    return NextResponse.json({ exam: toFrontendExam(updated) })
  } catch (error) {
    console.error("Unable to update exam:", error)
    return NextResponse.json({ error: "Unable to update exam" }, { status: 500 })
  }
}
