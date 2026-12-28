import { sendWebhook } from "@/lib/webhook";
import { newOrderAlertAllowed, recordRun } from "@/lib/automations";
import { MEADOWLAY_TENANT_ID } from "@/lib/mpesa";

const OWNER_PORTAL = "https://farm-template-origin-technologies1.vercel.app/admin";

export type OwnerOrderAlert = {
  id: string;
  createdAt: string;
  name: string;
  phone: string;
  email?: string | null;
  productName: string;
  option?: string | null;
  quantity: number;
  total: number;
  area: string;
  address?: string | null;
  deliveryDay?: string | null;
  notes?: string | null;
  paymentStatus?: string | null;
  items?: Array<{ name?: string; qty?: number; option?: string | null }>;
};

export function paymentStatusLabel(status?: string | null): string {
  if (status === "paid_verified") return "Paid";
  if (status === "stk_sent") return "Waiting for M-Pesa confirmation";
  if (status === "failed") return "Payment was not completed";
  if (status === "voided") return "Cancelled";
  return "Not paid yet";
}

export function ownerAlertText(order: OwnerOrderAlert): string {
  const items = order.items?.length
    ? order.items.map((item) => (item.qty ?? 1) + " x " + (item.name || "Item") + (item.option ? " (" + item.option + ")" : "")).join(", ")
    : order.quantity + " x " + order.productName + (order.option ? " (" + order.option + ")" : "");
  return [
    "New Meadowlay Farm order",
    "Order ID: " + order.id,
    "Customer: " + order.name,
    "Phone: " + order.phone,
    "Products: " + items,
    "Total: KSh " + Number(order.total || 0).toLocaleString("en-KE"),
    "Delivery area: " + (order.area || "Not given"),
    "Address: " + (order.address || "Not given"),
    "Delivery day: " + (order.deliveryDay || "Not given"),
    "Notes: " + (order.notes || "None"),
    "Payment status: " + paymentStatusLabel(order.paymentStatus),
    "Owner Portal: " + OWNER_PORTAL,
  ].join("\n");
}

/** Notify the owner about a newly saved order. Never throws. */
export async function notifyOwnerOfNewOrder(order: OwnerOrderAlert): Promise<void> {
  try {
    const preference = await newOrderAlertAllowed(MEADOWLAY_TENANT_ID);
    if (!preference.allowed) {
      await recordRun({
        tenantId: MEADOWLAY_TENANT_ID,
        key: "new_order_email",
        trigger: "order",
        status: "skipped",
        detail: "New order email alert is switched off.",
        recipient: preference.recipient,
      });
      return;
    }
    const sent = await sendWebhook("order.created", {
      order: {
        ...order,
        paymentStatus: paymentStatusLabel(order.paymentStatus),
        ownerPortalUrl: OWNER_PORTAL,
        alertText: ownerAlertText(order),
        ownerEmail: preference.recipient,
      },
    });
    await recordRun({
      tenantId: MEADOWLAY_TENANT_ID,
      key: "new_order_email",
      trigger: "order",
      status: sent.sent ? "success" : "failed",
      detail: sent.sent ? "New order alert handed to the mail sender." : "The new order alert could not be handed to the mail sender.",
      recipient: preference.recipient,
    });
  } catch (error) {
    console.warn("[orders] owner alert was not sent", error instanceof Error ? error.message : "unknown error");
  }
}
