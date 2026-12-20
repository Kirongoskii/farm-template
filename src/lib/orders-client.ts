/** Browser-side copy of orders placed on this device, so /admin shows them even when the server runs on another serverless instance. */
import type { Order, OrderStatus } from "@/lib/orders";

const KEY = "meadowlay-orders";
const STATUS_KEY = "meadowlay-order-status";

export function saveLocalOrder(o: Order) {
  try {
    const list = readLocalOrders().filter((x) => x.id !== o.id);
    list.unshift(o);
    localStorage.setItem(KEY, JSON.stringify(list.slice(0, 200)));
  } catch {}
}

export function readLocalOrders(): Order[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || "[]");
    return Array.isArray(v) ? (v as Order[]) : [];
  } catch { return []; }
}

export function readLocalStatuses(): Record<string, OrderStatus> {
  try { return JSON.parse(localStorage.getItem(STATUS_KEY) || "{}") as Record<string, OrderStatus>; } catch { return {}; }
}

export function saveLocalStatus(id: string, status: OrderStatus) {
  try {
    const s = readLocalStatuses();
    s[id] = status;
    localStorage.setItem(STATUS_KEY, JSON.stringify(s));
  } catch {}
}

/** Kenyan phone to WhatsApp digits: 0712... -> 254712..., +254... stays. */
export function waDigits(phone: string): string {
  let d = phone.replace(/\D/g, "");
  if (d.startsWith("00")) d = d.slice(2);
  if (d.startsWith("0")) d = "254" + d.slice(1);
  else if (d.length === 9 && /^[17]/.test(d)) d = "254" + d;
  return d;
}

/* ---------------- buyer's own orders (for /orders) ---------------- */
export const MY_ORDERS_KEY = "meadowlay_my_orders";
export type MyOrderRef = { id: string; phone: string; savedAt: string };

export function readMyOrders(): MyOrderRef[] {
  try {
    const v = JSON.parse(localStorage.getItem(MY_ORDERS_KEY) || "[]");
    return Array.isArray(v)
      ? (v as MyOrderRef[]).filter((x) => x && typeof x.id === "string" && typeof x.phone === "string")
      : [];
  } catch { return []; }
}

/** Remember an order this buyer placed (or looked up) so /orders can find it again on this device. */
export function saveMyOrder(id: string, phone: string) {
  try {
    const list = readMyOrders().filter((x) => x.id.toLowerCase() !== id.toLowerCase());
    list.unshift({ id, phone, savedAt: new Date().toISOString() });
    localStorage.setItem(MY_ORDERS_KEY, JSON.stringify(list.slice(0, 50)));
    window.dispatchEvent(new Event("meadowlay-my-orders"));
  } catch {}
}

export function removeMyOrder(id: string) {
  try {
    localStorage.setItem(MY_ORDERS_KEY, JSON.stringify(readMyOrders().filter((x) => x.id !== id)));
    window.dispatchEvent(new Event("meadowlay-my-orders"));
  } catch {}
}
