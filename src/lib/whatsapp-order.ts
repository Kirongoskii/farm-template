/* Builds the WhatsApp order message from the order form values. */
import { site, formatPrice, productById } from "@/config/site";
import type { Enquiry } from "@/lib/enquiry";

/** WhatsApp formatting: *bold*. Each product gets a line with quantity and line price. */
export function buildOrderMessage(e: Enquiry): string {
  const p = productById(e.productId);
  const qty = Number(e.quantity) || 0;
  const line = p ? p.price * qty : 0;
  const shell = site.carton.shells.find((s) => s.id === e.option)?.label;
  const via = e.contactVia === "whatsapp" ? "WhatsApp" : e.contactVia === "phone" ? "Phone call" : "Email";
  const lines = [
    `*New order for ${site.name}*`,
    "",
    `*Name:* ${e.name.trim()}`,
    `*Phone:* ${e.phone.trim()}`,
    e.email.trim() ? `*Email:* ${e.email.trim()}` : null,
    `*Delivery area:* ${e.area}`,
    e.address.trim() ? `*Address:* ${e.address.trim()}` : null,
    `*Preferred delivery day:* ${e.deliveryDay || "Any"}`,
    "",
    "*Order*",
    p ? `• ${p.name}${shell ? ` (${shell})` : ""} × ${qty} @ ${formatPrice(p.price)} = ${formatPrice(line)}` : null,
    `*Total: ${formatPrice(line)}*`,
    "",
    `*Notes:* ${e.message.trim() || "None"}`,
    `*Contact me by:* ${via}`,
  ];
  return lines.filter((l): l is string => l !== null).join("\n");
}

/** "Send copy on WhatsApp" message for an order already placed on the site, including its Order ID. */
export function buildOrderCopyMessage(e: Enquiry, orderId: string): string {
  const base = buildOrderMessage(e).replace("*New order for " + site.name + "*", "*Copy of my order on the " + site.name + " website*");
  return base.replace("*Name:*", "*Order ID:* " + orderId + "\n*Name:*");
}
