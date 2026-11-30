import { NextResponse } from "next/server"
import { getDashboardPayload } from "@/lib/server/store"

export async function GET() {
  return NextResponse.json(await getDashboardPayload())
}
