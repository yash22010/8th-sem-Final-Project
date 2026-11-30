import { NextResponse } from "next/server"
import { getStudentPayload } from "@/lib/server/store"

export async function GET(request: Request) {
  const studentId = Number(new URL(request.url).searchParams.get("studentId"))

  if (!Number.isInteger(studentId) || studentId <= 0) {
    return NextResponse.json({ error: "Invalid student id" }, { status: 400 })
  }

  try {
    const student = await getStudentPayload(studentId)
    if (student.status !== "active") {
      return NextResponse.json({ error: "Student account is inactive" }, { status: 403 })
    }

    return NextResponse.json({ user: student })
  } catch {
    return NextResponse.json({ error: "Student account not found" }, { status: 404 })
  }
}
