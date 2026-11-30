import { NextResponse } from "next/server"
import { loginAdmin, loginStudent } from "@/lib/server/store"

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      email?: string
      password?: string
      role?: "admin" | "student"
    }

    const email = body.email?.trim()
    const password = body.password ?? ""
    const role = body.role

    if (!email || !password || (role !== "admin" && role !== "student")) {
      return NextResponse.json({ error: "Invalid login payload" }, { status: 400 })
    }

    const user = role === "admin" ? loginAdmin(email, password) : await loginStudent(email, password)

    if (!user) {
      return NextResponse.json({ error: "Invalid email or password" }, { status: 401 })
    }

    return NextResponse.json({ user })
  } catch {
    return NextResponse.json({ error: "Unable to process login request" }, { status: 500 })
  }
}
