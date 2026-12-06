import { NextResponse } from "next/server";
import { listDepartments } from "@/lib/services/civic-service";

export async function GET() {
  const departments = await listDepartments();
  return NextResponse.json({ departments });
}
