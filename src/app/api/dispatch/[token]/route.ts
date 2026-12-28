import { NextResponse } from "next/server";
import { createServiceSupabaseClient } from "@/lib/supabase/server";

export async function GET(
  _request: Request,
  context: { params: Promise<{ token: string }> }
) {
  const { token } = await context.params;
  if (!token || token.length < 12) {
    return NextResponse.json({ error: "Invalid dispatch link." }, { status: 400 });
  }

  const service = createServiceSupabaseClient();
  if (!service) return NextResponse.json({ error: "Service unavailable." }, { status: 503 });

  const { data: sheet, error } = await service
    .from("rider_dispatch_sheets")
    .select("id, tenant_id, token, rider_name, rider_phone, dispatch_date, order_ids, status, expires_at, created_at")
    .eq("token", token)
    .maybeSingle();

  if (error || !sheet) {
    return NextResponse.json({ error: "Dispatch sheet not found." }, { status: 404 });
  }

  if (new Date(sheet.expires_at as string).getTime() < Date.now()) {
    return NextResponse.json({ error: "This dispatch sheet link has expired." }, { status: 410 });
  }

  const orderIds = (sheet.order_ids as string[]) ?? [];
  const [tenantRes, zonesRes, ordersRes] = await Promise.all([
    service.from("tenants").select("name, whatsapp_number").eq("id", sheet.tenant_id).maybeSingle(),
    service.from("delivery_zones").select("id, name").eq("tenant_id", sheet.tenant_id),
    orderIds.length > 0
      ? service
          .from("tenant_orders")
          .select("id, order_code, customer_name, customer_phone, delivery_zone_id, delivery_address, items, total_kes, payment_status, order_status, notes, created_at")
          .eq("tenant_id", sheet.tenant_id)
          .in("id", orderIds)
      : Promise.resolve({ data: [], error: null }),
  ]);

  const zoneMap = new Map((zonesRes.data ?? []).map((z) => [z.id as string, z.name as string]));
  const stops = (ordersRes.data ?? []).map((o) => ({
    ...o,
    zone_name: o.delivery_zone_id ? (zoneMap.get(o.delivery_zone_id as string) ?? "General Delivery") : "Farm Gate / General",
  }));

  return NextResponse.json({
    sheet: {
      id: sheet.id,
      riderName: sheet.rider_name,
      dispatchDate: sheet.dispatch_date,
      status: sheet.status,
      expiresAt: sheet.expires_at,
    },
    tenant: {
      name: tenantRes.data?.name ?? "Meadowlay Farm",
      whatsappNumber: tenantRes.data?.whatsapp_number ?? null,
    },
    stops,
  });
}
