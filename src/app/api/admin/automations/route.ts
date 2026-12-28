import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { AUTOMATION_KEYS, runAutomation, type AutomationKey } from "@/lib/automations";

async function ownerContext(tenantId: string) {
  const supabase = await createServerSupabaseClient();
  if (!supabase) return { error: NextResponse.json({ error: "The portal is not available yet." }, { status: 503 }) };
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: NextResponse.json({ error: "Please sign in." }, { status: 401 }) };
  const { data: membership } = await supabase
    .from("tenant_members")
    .select("role")
    .eq("tenant_id", tenantId)
    .eq("user_id", user.id)
    .maybeSingle();
  if (!membership || membership.role !== "owner") {
    return { error: NextResponse.json({ error: "Only the owner can manage automations." }, { status: 403 }) };
  }
  return { supabase };
}

export async function GET(req: Request) {
  const tenantId = new URL(req.url).searchParams.get("tenant_id") ?? "";
  if (!tenantId) return NextResponse.json({ error: "Business is required." }, { status: 400 });
  const ctx = await ownerContext(tenantId);
  if (ctx.error) return ctx.error;
  const [{ data: settings }, { data: runs }] = await Promise.all([
    ctx.supabase!.from("tenant_automation_settings").select("automation_key, enabled, run_hour, weekdays, recipient_email").eq("tenant_id", tenantId),
    ctx.supabase!.from("tenant_automation_runs").select("id, automation_key, trigger_kind, status, detail, recipient_email, created_at").eq("tenant_id", tenantId).order("created_at", { ascending: false }).limit(40),
  ]);
  return NextResponse.json({ settings: settings ?? [], runs: runs ?? [] }, { headers: { "Cache-Control": "no-store" } });
}

export async function PATCH(req: Request) {
  let body: { tenant_id?: string; automation_key?: string; enabled?: boolean; run_hour?: number; weekdays?: number[]; recipient_email?: string };
  try { body = await req.json(); } catch { return NextResponse.json({ error: "The change could not be read." }, { status: 400 }); }
  const tenantId = body.tenant_id ?? "";
  const key = body.automation_key as AutomationKey;
  if (!tenantId || !AUTOMATION_KEYS.includes(key)) return NextResponse.json({ error: "Choose an automation." }, { status: 400 });
  const ctx = await ownerContext(tenantId);
  if (ctx.error) return ctx.error;
  const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (typeof body.enabled === "boolean") patch.enabled = body.enabled;
  if (typeof body.run_hour === "number" && body.run_hour >= 0 && body.run_hour <= 23) patch.run_hour = Math.round(body.run_hour);
  if (Array.isArray(body.weekdays)) patch.weekdays = body.weekdays.filter((d) => Number.isInteger(d) && d >= 0 && d <= 6);
  if (typeof body.recipient_email === "string") {
    const email = body.recipient_email.trim();
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return NextResponse.json({ error: "Enter a valid email address." }, { status: 400 });
    patch.recipient_email = email || null;
  }
  const { error } = await ctx.supabase!.from("tenant_automation_settings").update(patch).eq("tenant_id", tenantId).eq("automation_key", key);
  if (error) return NextResponse.json({ error: "The automation setting could not be saved." }, { status: 500 });
  return NextResponse.json({ ok: true });
}

export async function POST(req: Request) {
  let body: { tenant_id?: string; automation_key?: string };
  try { body = await req.json(); } catch { return NextResponse.json({ error: "The request could not be read." }, { status: 400 }); }
  const tenantId = body.tenant_id ?? "";
  const key = body.automation_key as AutomationKey;
  if (!tenantId || !AUTOMATION_KEYS.includes(key)) return NextResponse.json({ error: "Choose an automation." }, { status: 400 });
  const ctx = await ownerContext(tenantId);
  if (ctx.error) return ctx.error;
  const result = await runAutomation(tenantId, key, "manual");
  return NextResponse.json(result, { status: result.ok ? 200 : 502 });
}
