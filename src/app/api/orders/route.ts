import { site, productById } from "@/config/site";
import { validateEnquiry, type Enquiry } from "@/lib/enquiry";
import { addOrder, listOrders, supabaseEnabled } from "@/lib/orders";
import { isAdminAuthed, adminLocked } from "@/lib/admin-auth";

const noStore = { "Cache-Control": "no-store" };

/** GET /api/orders: all orders for the dashboard. */
export async function GET() {
  if (!site.features.adminDashboard) return Response.json({ error: "Disabled" }, { status: 404 });
  if (!(await isAdminAuthed())) return Response.json({ error: "Sign in required" }, { status: 401 });
  try {
    return Response.json({ orders: await listOrders(), storage: supabaseEnabled() ? "supabase" : "memory", locked: adminLocked() }, { headers: noStore });
  } catch (e) {
    return Response.json({ error: String(e) }, { status: 500 });
  }
}

/** POST /api/orders: record an order (same shape as the order form) and return it, so the browser can keep a copy. */
export async function POST(req: Request) {
  if (!site.features.adminDashboard) return Response.json({ error: "Disabled" }, { status: 404 });
  let body: Partial<Enquiry> & { orderId?: string };
  try { body = (await req.json()) as typeof body; } catch { return Response.json({ ok: false, error: "Invalid JSON" }, { status: 400 }); }
  if (body.company) return Response.json({ ok: true });
  const errors = validateEnquiry(body);
  if (Object.keys(errors).length) return Response.json({ ok: false, errors }, { status: 422 });
  if (!productById(body.productId!)) return Response.json({ ok: false }, { status: 422 });
  try {
    const order = await addOrder({
      id: body.orderId,
      name: body.name!, phone: body.phone!, email: body.email, productId: body.productId!, option: body.option,
      quantity: Number(body.quantity), area: body.area!, address: body.address, deliveryDay: body.deliveryDay, notes: body.message,
    });
    return Response.json({ ok: true, order });
  } catch (e) {
    return Response.json({ ok: false, error: String(e) }, { status: 500 });
  }
}
