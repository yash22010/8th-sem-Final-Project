import { NextResponse } from "next/server"
import { getReportPayload } from "@/lib/server/store"

export async function GET() {
  return NextResponse.json(await getReportPayload())
}
