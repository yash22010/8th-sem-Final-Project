import { NextResponse } from "next/server"
import { createStudentInStore, getStudentsPayload } from "@/lib/server/store"

function toPositiveInt(value: string | null, fallback: number) {
  if (!value) return fallback
  const parsed = Number(value)
  if (!Number.isFinite(parsed) || parsed <= 0) return fallback
  return Math.floor(parsed)
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const page = toPositiveInt(searchParams.get("page"), 1)
  const pageSize = toPositiveInt(searchParams.get("pageSize"), 50)
  const search = searchParams.get("search") || undefined
  const department = searchParams.get("department") || undefined

  const payload = await getStudentsPayload(page, pageSize, search, department)
  return NextResponse.json(payload)
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      name?: string
      email?: string
      password?: string
      enrollmentNumber?: string
      department?: string
      semester?: number
      status?: "active" | "inactive"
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

    const student = await createStudentInStore({
      name,
      email,
      password,
      enrollmentNumber,
      department,
      semester,
      status,
    })

    return NextResponse.json({ student }, { status: 201 })
  } catch (error) {
    if (error instanceof Error && error.message.includes("already exists")) {
      return NextResponse.json({ error: error.message }, { status: 409 })
    }

    return NextResponse.json({ error: "Unable to create student" }, { status: 500 })
  }
}
