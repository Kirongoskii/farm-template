import { NextResponse } from "next/server";
import { createServerSupabaseClient, createServiceSupabaseClient } from "@/lib/supabase/server";
import { formatKes, getEatDateString, type TenantOrderItem } from "@/lib/tenant-types";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const requestedSlug = (searchParams.get("slug") ?? "meadowlay-farm").trim().toLowerCase();

  const authHeader = req.headers.get("authorization") ?? "";
  const cronSecret = process.env.CRON_SECRET;
  const isCronAuthed = Boolean(cronSecret && authHeader === `Bearer ${cronSecret}`);

  let client = isCronAuthed ? createServiceSupabaseClient() : null;
  let tenantId: string | null = null;
  let tenantName = "Meadowlay Farm";

  if (!isCronAuthed) {
    const serverSupa = await createServerSupabaseClient();
    if (!serverSupa) {
      return NextResponse.json({ error: "Database connection not configured." }, { status: 503 });
    }
    const {
      data: { user },
    } = await serverSupa.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: "Sign in required." }, { status: 401 });
    }
    client = serverSupa;
  }

  if (!client) {
    return NextResponse.json({ error: "Server credentials not configured." }, { status: 503 });
  }

  const { data: tenant } = await client
    .from("tenants")
    .select("id, slug, name, owner_alert_email, daily_digest_hour")
    .eq("slug", requestedSlug)
    .maybeSingle();

  if (!tenant) {
    return NextResponse.json({ error: "Business not found or access denied." }, { status: 404 });
  }

  tenantId = tenant.id;
  tenantName = tenant.name;

  const todayEat = getEatDateString();
  const startOfEatDayIso = `${todayEat}T00:00:00+03:00`;

  const { data: orders, error: ordersError } = await client
    .from("tenant_orders")
    .select("id, order_code, total_kes, payment_status, order_status, items, created_at")
    .eq("tenant_id", tenantId)
    .gte("created_at", startOfEatDayIso)
    .order("created_at", { ascending: false });

  if (ordersError) {
    return NextResponse.json({ error: "Unable to compute daily summary." }, { status: 500 });
  }

  const rows = orders ?? [];
  const verifiedOrders = rows.filter((o) => o.payment_status === "paid_verified");
  const awaitingOrders = rows.filter(
    (o) => (o.payment_status === "unpaid" || o.payment_status === "stk_sent") && o.order_status !== "cancelled"
  );
  const cancelledCount = rows.filter((o) => o.order_status === "cancelled").length;

  const verifiedTotalKes = verifiedOrders.reduce((sum, o) => sum + Number(o.total_kes ?? 0), 0);
  const awaitingTotalKes = awaitingOrders.reduce((sum, o) => sum + Number(o.total_kes ?? 0), 0);

  const itemCounts = new Map<string, number>();
  for (const ord of rows) {
    if (ord.order_status === "cancelled") continue;
    const items = Array.isArray(ord.items) ? (ord.items as TenantOrderItem[]) : [];
    for (const item of items) {
      const label = item.name || item.sku || "Item";
      itemCounts.set(label, (itemCounts.get(label) ?? 0) + Number(item.qty ?? 1));
    }
  }

  const topItems = Array.from(itemCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([name, qty]) => ({ name, qty }));

  const summaryText = [
    `${tenantName} — 7:00 PM Owner Summary (${todayEat}, EAT)`,
    `Orders today: ${rows.length} (${verifiedOrders.length} verified M-Pesa, ${awaitingOrders.length} awaiting payment)`,
    `Verified M-Pesa total: ${formatKes(verifiedTotalKes)}`,
    awaitingOrders.length > 0 ? `Awaiting payment: ${formatKes(awaitingTotalKes)}` : null,
    topItems.length > 0
      ? `Top items: ${topItems.map((i) => `${i.name} (${i.qty})`).join(", ")}`
      : "No items ordered yet today.",
  ]
    .filter(Boolean)
    .join("\n");

  return NextResponse.json({
    tenant: {
      id: tenant.id,
      slug: tenant.slug,
      name: tenant.name,
      owner_alert_email: tenant.owner_alert_email,
      daily_digest_hour: tenant.daily_digest_hour,
    },
    date_eat: todayEat,
    order_count: rows.length,
    verified_order_count: verifiedOrders.length,
    verified_mpesa_total_kes: verifiedTotalKes,
    awaiting_payment_count: awaitingOrders.length,
    awaiting_payment_total_kes: awaitingTotalKes,
    cancelled_count: cancelledCount,
    top_items: topItems,
    summary_text: summaryText,
  });
}
