import { validateEnquiry, type Enquiry } from "@/lib/enquiry";
import { productById } from "@/config/site";
import { createServiceSupabaseClient } from "@/lib/supabase/server";
import { notifyOwnerOfNewOrder } from "@/lib/owner-alert";

/**
 * POST /api/enquiry: on-site ordering.
 * The database prices the order, checks stock and the delivery zone, and saves it
 * for the Owner Portal. Customers cannot set the price, fee, or payment status.
 */

type PlaceResult = {
  ok?: boolean;
  duplicate?: boolean;
  error?: string;
  order_code?: string;
  created_at?: string;
  customer_name?: string;
  customer_phone?: string;
  product_id?: string;
  product_name?: string;
  quantity?: number;
  unit_price_kes?: number;
  total_kes?: number;
  delivery_area?: string;
  delivery_fee_kes?: number;
  items?: Array<{ product_id?: string; name?: string; qty?: number; unit_price_kes?: number; option?: string | null }>;
  order_status?: string;
  payment_status?: string;
};

export async function POST(req: Request) {
  let body: Partial<Enquiry> & { requestId?: string; zoneId?: string };
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return Response.json({ ok: false, error: "Invalid request" }, { status: 400 });
  }
  if (body.company) return Response.json({ ok: true });

  const errors = validateEnquiry(body);
  if (Object.keys(errors).length) return Response.json({ ok: false, errors }, { status: 422 });
  if (!productById(body.productId!)) return Response.json({ ok: false, errors: { productId: "Pick a product." } }, { status: 422 });

  const zoneRef = (body.zoneId || body.area || "").trim();
  const requestId = typeof body.requestId === "string" && /^[A-Za-z0-9_-]{8,80}$/.test(body.requestId)
    ? body.requestId
    : crypto.randomUUID();

  const service = createServiceSupabaseClient();
  if (!service) {
    return Response.json({ ok: false, error: "We couldn't save your order just now. Please try again, or order on WhatsApp." }, { status: 503 });
  }

  let zoneId = zoneRef;
  const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  if (!uuid.test(zoneRef)) {
    const { data: zones } = await service
      .from("delivery_zones")
      .select("id, name, tenants!inner(slug)")
      .eq("is_active", true)
      .eq("tenants.slug", "meadowlay-farm");
    const match = (zones ?? []).find((z) => String(z.name).toLowerCase() === zoneRef.toLowerCase());
    if (!match) {
      return Response.json({ ok: false, errors: { area: "Choose a delivery area that is open today." } }, { status: 422 });
    }
    zoneId = match.id as string;
  }

  const { data, error } = await service.rpc("place_storefront_order", {
    p_tenant_slug: "meadowlay-farm",
    p_product_id: body.productId,
    p_quantity: Number(body.quantity),
    p_zone_id: zoneId,
    p_name: body.name!.trim(),
    p_phone: body.phone!.trim(),
    p_email: body.email?.trim() || null,
    p_address: body.address?.trim() || null,
    p_option: body.option || null,
    p_delivery_day: body.deliveryDay || null,
    p_notes: body.message?.trim() || null,
    p_request_id: requestId,
  });

  if (error) {
    console.error("[orders] could not save order", error.message);
    return Response.json({ ok: false, error: "We couldn't save your order just now. Please try again, or order on WhatsApp." }, { status: 500 });
  }

  const result = (data ?? {}) as PlaceResult;
  if (!result.ok || !result.order_code) {
    return Response.json({ ok: false, error: result.error || "We couldn't save your order just now." }, { status: 422 });
  }

  const item = Array.isArray(result.items) ? result.items[0] : undefined;
  const order = {
    id: result.order_code,
    createdAt: result.created_at ?? new Date().toISOString(),
    status: "new",
    name: result.customer_name ?? body.name!.trim(),
    phone: result.customer_phone ?? body.phone!.trim(),
    productId: result.product_id ?? item?.product_id ?? body.productId,
    productName: result.product_name ?? item?.name ?? productById(body.productId!)?.name ?? "Order",
    option: body.option || item?.option || null,
    quantity: result.quantity ?? item?.qty ?? Number(body.quantity),
    unitPrice: result.unit_price_kes ?? item?.unit_price_kes ?? 0,
    total: result.total_kes ?? 0,
    area: result.delivery_area ?? "",
    address: body.address?.trim() || null,
    deliveryDay: body.deliveryDay || null,
    notes: body.message?.trim() || null,
    deliveryFee: result.delivery_fee_kes ?? 0,
  };

  if (!result.duplicate) {
    await notifyOwnerOfNewOrder({
      id: order.id,
      createdAt: order.createdAt,
      name: order.name,
      phone: order.phone,
      email: body.email?.trim() || null,
      productName: order.productName,
      option: order.option,
      quantity: order.quantity,
      total: order.total,
      area: order.area,
      address: order.address,
      deliveryDay: order.deliveryDay,
      notes: order.notes,
      paymentStatus: result.payment_status ?? "unpaid",
      items: result.items,
    });
  }

  return Response.json({ ok: true, order, duplicate: !!result.duplicate }, { headers: { "Cache-Control": "no-store" } });
}
