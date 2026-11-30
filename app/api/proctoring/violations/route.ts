import { NextResponse } from "next/server"
import { saveViolationInStore } from "@/lib/server/store"

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      examId?: string
      studentId?: number
      type?: string
      timestamp?: string
      message?: string
    }

    if (!body.examId || !body.studentId || !body.type) {
      return NextResponse.json({ error: "Invalid violation payload" }, { status: 400 })
    }

    const saved = await saveViolationInStore({
      examId: body.examId,
      studentId: body.studentId,
      type: body.type,
      timestamp: body.timestamp ?? new Date().toISOString(),
      message: body.message ?? "",
    })

    return NextResponse.json({ violation: saved }, { status: 201 })
  } catch {
    return NextResponse.json({ error: "Unable to save violation" }, { status: 500 })
  }
}
