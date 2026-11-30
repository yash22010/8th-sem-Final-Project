import { NextResponse } from "next/server"
import { getDepartments } from "@/lib/data/students"

export async function GET() {
  return NextResponse.json({ departments: getDepartments() })
}
