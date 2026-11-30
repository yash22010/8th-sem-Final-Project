import { NextResponse } from "next/server"
import { getViolationsByExamFromStore } from "@/lib/server/store"

export async function GET(_request: Request, context: { params: Promise<{ examId: string }> }) {
  const { examId } = await context.params
  const violations = await getViolationsByExamFromStore(examId)
  return NextResponse.json({ violations })
}
