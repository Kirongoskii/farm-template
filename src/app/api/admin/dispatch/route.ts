import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const supabase = await createServerSupabaseClient();
  if (!supabase) return NextResponse.json({ error: "Database not configured." }, { status: 503 });

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const url = new URL(request.url);
  const tenantId = url.searchParams.get("tenantId") ?? "";
  if (!tenantId) return NextResponse.json({ error: "Missing tenantId" }, { status: 400 });

  const { data, error } = await supabase
    .from("rider_dispatch_sheets")
    .select("*")
    .eq("tenant_id", tenantId)
    .order("created_at", { ascending: false })
    .limit(12);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ sheets: data ?? [] });
}

export async function POST(request: Request) {
  const supabase = await createServerSupabaseClient();
  if (!supabase) return NextResponse.json({ error: "Database not configured." }, { status: 503 });

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = (await request.json().catch(() => ({}))) as {
    tenantId?: string;
    riderName?: string;
    riderPhone?: string;
    orderIds?: string[];
    markDispatched?: boolean;
  };

  const tenantId = String(body.tenantId ?? "").trim();
  const orderIds = Array.isArray(body.orderIds) ? body.orderIds.filter((x) => typeof x === "string" && x.length > 10) : [];
  if (!tenantId || orderIds.length === 0) {
    return NextResponse.json({ error: "Select at least one order for the rider dispatch sheet." }, { status: 400 });
  }

  // Verify membership
  const { data: member } = await supabase
    .from("tenant_members")
    .select("id")
    .eq("tenant_id", tenantId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (!member) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  // Verify all orderIds belong to this tenant
  const { data: validOrders, error: ordErr } = await supabase
    .from("tenant_orders")
    .select("id, order_status")
    .eq("tenant_id", tenantId)
    .in("id", orderIds);

  if (ordErr) return NextResponse.json({ error: ordErr.message }, { status: 500 });
  const verifiedIds = (validOrders ?? []).map((o) => o.id as string);
  if (verifiedIds.length === 0) {
    return NextResponse.json({ error: "No matching orders found for this business." }, { status: 400 });
  }

  const token = crypto.randomBytes(18).toString("base64url");
  const riderName = String(body.riderName ?? "").trim() || "Delivery Rider";
  const riderPhone = String(body.riderPhone ?? "").trim() || null;

  const { data: sheet, error: insErr } = await supabase
    .from("rider_dispatch_sheets")
    .insert({
      tenant_id: tenantId,
      token,
      rider_name: riderName,
      rider_phone: riderPhone,
      order_ids: verifiedIds,
      created_by: user.id,
    })
    .select("*")
    .single();

  if (insErr) return NextResponse.json({ error: insErr.message }, { status: 500 });

  if (body.markDispatched !== false) {
    const toDispatch = (validOrders ?? [])
      .filter((o) => ["new", "confirmed", "packing"].includes(String(o.order_status)))
      .map((o) => o.id as string);
    if (toDispatch.length > 0) {
      await supabase
        .from("tenant_orders")
        .update({ order_status: "dispatched", updated_at: new Date().toISOString() })
        .eq("tenant_id", tenantId)
        .in("id", toDispatch);
    }
  }

  const origin = new URL(request.url).origin;
  return NextResponse.json({
    sheet,
    url: `${origin}/dispatch/${token}`,
  });
}
