import { NextResponse } from "next/server";
import { createServiceSupabaseClient } from "@/lib/supabase/server";

export async function POST(
  request: Request,
  context: { params: Promise<{ token: string }> }
) {
  const { token } = await context.params;
  if (!token || token.length < 12) {
    return NextResponse.json({ error: "Invalid dispatch link." }, { status: 400 });
  }

  const body = (await request.json().catch(() => ({}))) as { orderId?: string; delivered?: boolean };
  const orderId = String(body.orderId ?? "").trim();
  const delivered = body.delivered !== false;
  if (!orderId) return NextResponse.json({ error: "Missing orderId" }, { status: 400 });

  const service = createServiceSupabaseClient();
  if (!service) return NextResponse.json({ error: "Service unavailable." }, { status: 503 });

  const { data: sheet } = await service
    .from("rider_dispatch_sheets")
    .select("id, tenant_id, order_ids, expires_at")
    .eq("token", token)
    .maybeSingle();

  if (!sheet) return NextResponse.json({ error: "Dispatch sheet not found." }, { status: 404 });
  if (new Date(sheet.expires_at as string).getTime() < Date.now()) {
    return NextResponse.json({ error: "This dispatch sheet link has expired." }, { status: 410 });
  }

  const allowedIds = (sheet.order_ids as string[]) ?? [];
  if (!allowedIds.includes(orderId)) {
    return NextResponse.json({ error: "Order is not on this dispatch sheet." }, { status: 403 });
  }

  const nextStatus = delivered ? "delivered" : "dispatched";
  const { error: updErr } = await service
    .from("tenant_orders")
    .update({ order_status: nextStatus, updated_at: new Date().toISOString() })
    .eq("id", orderId)
    .eq("tenant_id", sheet.tenant_id);

  if (updErr) return NextResponse.json({ error: updErr.message }, { status: 500 });

  // Update sheet status if all stops are delivered
  const { data: remaining } = await service
    .from("tenant_orders")
    .select("id, order_status")
    .eq("tenant_id", sheet.tenant_id)
    .in("id", allowedIds);

  const allDone = (remaining ?? []).length > 0 && (remaining ?? []).every((o) => o.order_status === "delivered");
  await service
    .from("rider_dispatch_sheets")
    .update({ status: allDone ? "completed" : "active", updated_at: new Date().toISOString() })
    .eq("id", sheet.id);

  return NextResponse.json({ ok: true, orderId, orderStatus: nextStatus, allDone });
}
