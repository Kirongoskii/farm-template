import { NextResponse } from "next/server";

/** C2B is disabled for the sandbox rollout. Incoming Till/Paybill notices are acknowledged and ignored. */
export async function POST() {
  return NextResponse.json({
    ResultCode: 0,
    ResultDesc: "Accepted",
    ignored: true,
  });
}

export async function GET() {
  return NextResponse.json({
    ok: true,
    enabled: false,
    message: "Till and Paybill confirmations are switched off for sandbox testing.",
  });
}
