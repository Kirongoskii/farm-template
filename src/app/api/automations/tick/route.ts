import { NextResponse } from "next/server";
import { createServiceSupabaseClient } from "@/lib/supabase/server";
import { runDueAutomations } from "@/lib/automations";

export async function POST(req: Request) {
  const db = createServiceSupabaseClient();
  if (!db) return NextResponse.json({ error: "Not available." }, { status: 503 });
  const provided = req.headers.get("x-automation-schedule") ?? "";
  const { data } = await db.from("automation_scheduler_secret").select("secret").eq("id", 1).maybeSingle();
  if (!data?.secret || provided !== data.secret) {
    return NextResponse.json({ error: "Not allowed." }, { status: 401 });
  }
  const result = await runDueAutomations();
  return NextResponse.json(result, { headers: { "Cache-Control": "no-store" } });
}
