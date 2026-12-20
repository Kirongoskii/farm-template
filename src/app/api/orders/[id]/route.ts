import { site } from "@/config/site";
import { getOrderById, isStatus, updateOrderStatus } from "@/lib/orders";
import { isAdminAuthed } from "@/lib/admin-auth";
import { sendOrderStatusChanged } from "@/lib/webhook";

/** PATCH /api/orders/[id] { status }: change an order's status. */
export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  if (!site.features.adminDashboard) return Response.json({ error: "Disabled" }, { status: 404 });
  if (!(await isAdminAuthed())) return Response.json({ error: "Sign in required" }, { status: 401 });
  const { id } = await ctx.params;
  let status: unknown;
  try { status = ((await req.json()) as { status?: unknown }).status; } catch { return Response.json({ error: "Invalid JSON" }, { status: 400 }); }
  if (!isStatus(status)) return Response.json({ error: "Unknown status" }, { status: 422 });
  try {
    const orderId = decodeURIComponent(id);
    const before = await getOrderById(orderId).catch(() => null);
    // copy: in memory storage the looked-up object is mutated by updateOrderStatus
    const previousStatus = before?.status;
    const found = await updateOrderStatus(orderId, status);
    // automation webhook (n8n): only when the status really changed; never throws, max ~4 s
    if (found && before && previousStatus && previousStatus !== status) {
      await sendOrderStatusChanged({ ...before, status }, previousStatus, status);
    }
    // not found can happen in demo mode when the order only lives in this browser's localStorage
    return Response.json({ ok: true, found });
  } catch (e) {
    return Response.json({ error: String(e) }, { status: 500 });
  }
}
