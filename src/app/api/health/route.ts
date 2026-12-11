import { NextResponse } from "next/server";
import { getEnvStatus } from "@/lib/env";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(): Promise<Response> {
  const status = getEnvStatus();
  return NextResponse.json(status, { status: status.ok ? 200 : 503 });
}
