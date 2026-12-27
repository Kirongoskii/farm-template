import { getOrderById, phonesMatch, type Order, type OrderStatus } from "@/lib/orders";
import { createServiceSupabaseClient } from "@/lib/supabase/server";

/**
 * POST /api/orders/lookup: public buyer order lookup for /orders. Not locked by ADMIN_PASSWORD.
 *
 * Security: an order is only returned when BOTH its id AND the phone number used to place it match.
 * Never lists orders, and never looks up by id alone or phone alone.
 * Body: { id, phone } or { lookups: [{ id, phone }, ...] } (max 20).
 */

const MAX_BATCH = 20;
const noStore = { "Cache-Control": "no-store" };

type Lookup = { id: string; phone: string };

/** Only fields the buyer needs to see their own order. No email, address or internal flags. */
const safe = (o: Order) => ({
  id: o.id,
  createdAt: o.createdAt,
  status: o.status,
  name: o.name,
  productName: o.productName,
  option: o.option ?? null,
  quantity: o.quantity,
  unitPrice: o.unitPrice,
  total: o.total,
  area: o.area,
  deliveryDay: o.deliveryDay ?? null,
  notes: o.notes ?? null,
});

const parse = (x: unknown): Lookup | null => {
  if (!x || typeof x !== "object") return null;
  const { id, phone } = x as { id?: unknown; phone?: unknown };
  if (typeof id !== "string" || typeof phone !== "string") return null;
  const i = id.trim(), p = phone.trim();
  if (!i || !p || i.length > 40 || p.length > 30) return null;
  if (p.replace(/\D/g, "").length < 7) return null;
  return { id: i, phone: p };
};

const STATUS_FROM_PORTAL: Record<string, OrderStatus> = {
  new: "new",
  confirmed: "confirmed",
  packing: "confirmed",
  dispatched: "out_for_delivery",
  delivered: "delivered",
  cancelled: "cancelled",
};

async function getPortalOrder(id: string): Promise<Order | null> {
  const clean = id.trim();
  if (!/^[A-Za-z0-9_-]{3,40}$/.test(clean)) return null;
  const service = createServiceSupabaseClient();
  if (!service) return null;
  const { data: tenant } = await service.from("tenants").select("id").eq("slug", "meadowlay-farm").maybeSingle();
  if (!tenant) return null;
  const { data } = await service
    .from("tenant_orders")
    .select("order_code, created_at, customer_name, customer_phone, items, total_kes, delivery_area, delivery_address, notes, order_status")
    .eq("tenant_id", tenant.id)
    .ilike("order_code", clean)
    .maybeSingle();
  if (!data) return null;
  const items = Array.isArray(data.items) ? data.items as Array<{ product_id?: string; name?: string; qty?: number; unit_price_kes?: number; option?: string | null }> : [];
  const item = items[0];
  return {
    id: String(data.order_code),
    createdAt: String(data.created_at),
    name: String(data.customer_name),
    phone: String(data.customer_phone),
    productId: item?.product_id ?? "",
    productName: item?.name ?? "Order",
    option: item?.option ?? null,
    quantity: Number(item?.qty ?? 1),
    unitPrice: Number(item?.unit_price_kes ?? 0),
    total: Number(data.total_kes ?? 0),
    area: String(data.delivery_area ?? ""),
    address: (data.delivery_address as string) ?? null,
    notes: (data.notes as string) ?? null,
    status: STATUS_FROM_PORTAL[String(data.order_status)] ?? "new",
  };
}

export async function POST(req: Request) {
  let body: unknown;
  try { body = await req.json(); } catch { return Response.json({ ok: false, error: "Invalid JSON" }, { status: 400 }); }

  const b = (body ?? {}) as { id?: unknown; phone?: unknown; lookups?: unknown };
  let lookups: Lookup[] = [];
  if (Array.isArray(b.lookups)) {
    if (b.lookups.length > MAX_BATCH) return Response.json({ ok: false, error: "Too many lookups (max " + MAX_BATCH + ")." }, { status: 400 });
    lookups = b.lookups.map(parse).filter((l): l is Lookup => l !== null);
  } else {
    const one = parse(b);
    if (!one) return Response.json({ ok: false, error: "Enter both your Order ID and the phone number you ordered with." }, { status: 400 });
    lookups = [one];
  }

  try {
    const orders = [];
    const seen = new Set<string>();
    for (const l of lookups) {
      const o = (await getPortalOrder(l.id)) ?? (await getOrderById(l.id));
      if (o && phonesMatch(o.phone, l.phone) && !seen.has(o.id)) {
        seen.add(o.id);
        orders.push(safe(o));
      }
    }
    return Response.json({ ok: true, orders }, { headers: noStore });
  } catch (e) {
    console.error("[lookup] failed", e);
    return Response.json({ ok: false, error: "We couldn't check your orders just now. Please try again." }, { status: 500 });
  }
}
