import { NextResponse } from "next/server"
import { deleteStudentFromStore, getStudentPayload, updateStudentInStore } from "@/lib/server/store"

export async function GET(_request: Request, context: { params: Promise<{ studentId: string }> }) {
  try {
    const { studentId } = await context.params
    const parsedStudentId = Number(studentId)

    if (!Number.isFinite(parsedStudentId) || parsedStudentId <= 0) {
      return NextResponse.json({ error: "Invalid student id" }, { status: 400 })
    }

    const student = await getStudentPayload(parsedStudentId)
    return NextResponse.json({ student })
  } catch {
    return NextResponse.json({ error: "Student not found" }, { status: 404 })
  }
}

export async function DELETE(_request: Request, context: { params: Promise<{ studentId: string }> }) {
  try {
    const { studentId } = await context.params
    const parsedStudentId = Number(studentId)

    if (!Number.isFinite(parsedStudentId) || parsedStudentId <= 0) {
      return NextResponse.json({ error: "Invalid student id" }, { status: 400 })
    }

    const deleted = await deleteStudentFromStore(parsedStudentId)
    if (!deleted) {
      return NextResponse.json({ error: "Student not found" }, { status: 404 })
    }

    return NextResponse.json({ ok: true })
  } catch {
    return NextResponse.json({ error: "Unable to delete student" }, { status: 500 })
  }
}

export async function PUT(request: Request, context: { params: Promise<{ studentId: string }> }) {
  try {
    const { studentId } = await context.params
    const parsedStudentId = Number(studentId)

    if (!Number.isFinite(parsedStudentId) || parsedStudentId <= 0) {
      return NextResponse.json({ error: "Invalid student id" }, { status: 400 })
    }

    const body = (await request.json()) as {
      name?: string
      email?: string
      password?: string
      enrollmentNumber?: string
      department?: string
      semester?: number
      status?: "active" | "inactive"
      avatar?: string
      joinDate?: string
    }

    const name = body.name?.trim()
    const email = body.email?.trim()
    const password = body.password?.trim()
    const enrollmentNumber = body.enrollmentNumber?.trim()
    const department = body.department?.trim()
    const semester = Number(body.semester)
    const status = body.status

    if (!name || !email || !password || !enrollmentNumber || !department) {
      return NextResponse.json({ error: "Missing required student fields" }, { status: 400 })
    }

    if (!Number.isInteger(semester) || semester < 1 || semester > 8) {
      return NextResponse.json({ error: "Semester must be between 1 and 8" }, { status: 400 })
    }

    if (status !== "active" && status !== "inactive") {
      return NextResponse.json({ error: "Invalid student status" }, { status: 400 })
    }

    const student = await updateStudentInStore(parsedStudentId, {
      name,
      email,
      password,
      enrollmentNumber,
      department,
      semester,
      status,
      avatar: body.avatar,
      joinDate: body.joinDate,
    })

    if (!student) {
      return NextResponse.json({ error: "Student not found" }, { status: 404 })
    }

    return NextResponse.json({ student })
  } catch (error) {
    if (error instanceof Error && error.message.includes("already exists")) {
      return NextResponse.json({ error: error.message }, { status: 409 })
    }

    return NextResponse.json({ error: "Unable to update student" }, { status: 500 })
  }
}
