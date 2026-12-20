import { validateEnquiry, type Enquiry } from "@/lib/enquiry";
import { productById } from "@/config/site";
import { addOrder, type Order } from "@/lib/orders";
import { sendOrderCreated } from "@/lib/webhook";

/**
 * POST /api/enquiry: on-site ordering. The order form waits for this response.
 * Validates on the server, saves the order (Supabase in production, server memory in local demo mode)
 * and returns { ok: true, order } with the saved order, including its generated ORD-... id and status "new".
 * WhatsApp is only an optional follow-up the buyer can choose on the confirmation card.
 */

/** Buyer-facing view of an order (no internal fields beyond what the buyer entered). */
const buyerView = (o: Order) => ({
  id: o.id, createdAt: o.createdAt, status: o.status, name: o.name, phone: o.phone,
  productId: o.productId, productName: o.productName, option: o.option ?? null, quantity: o.quantity,
  unitPrice: o.unitPrice, total: o.total, area: o.area, address: o.address ?? null, deliveryDay: o.deliveryDay ?? null, notes: o.notes ?? null,
});

export async function POST(req: Request) {
  let body: Partial<Enquiry>;
  try {
    body = (await req.json()) as Partial<Enquiry>;
  } catch {
    return Response.json({ ok: false, error: "Invalid JSON" }, { status: 400 });
  }
  // honeypot filled in: pretend it worked, drop it
  if (body.company) return Response.json({ ok: true });

  const errors = validateEnquiry(body);
  if (Object.keys(errors).length) return Response.json({ ok: false, errors }, { status: 422 });
  if (!productById(body.productId!)) return Response.json({ ok: false, errors: { productId: "Pick a product." } }, { status: 422 });

  const enquiry = {
    receivedAt: new Date().toISOString(),
    name: body.name!.trim(),
    phone: body.phone!.trim(),
    email: body.email?.trim() || null,
    product: productById(body.productId!)?.name,
    option: body.option || null,
    quantity: Number(body.quantity),
    area: body.area,
    address: body.address?.trim() || null,
    message: body.message?.trim() || null,
    deliveryDay: body.deliveryDay || null,
    contactVia: body.contactVia,
  };
  console.log("[enquiry]", JSON.stringify(enquiry));

  try {
    // the id is always generated on the server, so a buyer can't overwrite an existing order
    const order = await addOrder({
      name: enquiry.name, phone: enquiry.phone, email: enquiry.email, productId: body.productId!, option: body.option,
      quantity: enquiry.quantity, area: enquiry.area!, address: enquiry.address, deliveryDay: enquiry.deliveryDay, notes: enquiry.message,
    });
    await sendOrderCreated(order); // signed automation webhook (n8n); never throws, max ~4 s
    return Response.json({ ok: true, order: buyerView(order) }, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    console.error("[orders] could not save order", e);
    return Response.json({ ok: false, error: "We couldn't save your order just now. Please try again, or order on WhatsApp." }, { status: 500 });
  }
}
