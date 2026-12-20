/**
 * Orders store for the /admin dashboard.
 *
 * - Supabase mode: when SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are set, orders are stored in the
 *   "orders" table (see supabase/schema.sql) through Supabase's REST API (no extra package needed).
 * - Free demo mode (default): 5 seeded demo orders plus orders submitted on the site, kept in server
 *   memory. Serverless instances don't share memory, so the browser also keeps submitted orders and
 *   status changes in localStorage (src/lib/orders-client.ts) and the dashboard merges them.
 */
import { site, productById } from "@/config/site";

export const ORDER_STATUSES = ["new", "confirmed", "out_for_delivery", "delivered", "cancelled"] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];
export const STATUS_LABEL: Record<OrderStatus, string> = {
  new: "New",
  confirmed: "Confirmed",
  out_for_delivery: "Out for delivery",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

export type Order = {
  id: string;
  createdAt: string;
  name: string;
  phone: string;
  email?: string | null;
  productId: string;
  productName: string;
  option?: string | null;
  quantity: number;
  unitPrice: number;
  total: number;
  area: string;
  address?: string | null;
  deliveryDay?: string | null;
  notes?: string | null;
  status: OrderStatus;
  demo?: boolean;
};

export const isStatus = (s: unknown): s is OrderStatus => typeof s === "string" && (ORDER_STATUSES as readonly string[]).includes(s);

export const supabaseEnabled = () => !!(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);

const hoursAgo = (h: number) => new Date(Date.now() - h * 3600_000).toISOString();

function demo(id: string, h: number, name: string, phone: string, productId: string, quantity: number, area: string, address: string, deliveryDay: string, status: OrderStatus, notes?: string): Order {
  const p = productById(productId)!;
  return { id, createdAt: hoursAgo(h), name, phone, productId, productName: p.name, option: "brown", quantity, unitPrice: p.price, total: p.price * quantity, area, address, deliveryDay, notes: notes ?? null, status, demo: true };
}

const seed = (): Order[] => [
  demo("DEMO-1005", 2, "Achieng Otieno", "0712 345 101", "tray", 2, "Kilimani", "Argwings Kodhek Rd, apartment 3B", "Wednesday", "new", "Please call when at the gate."),
  demo("DEMO-1004", 7, "Brian Mwangi", "0722 555 202", "half-tray", 1, "Westlands", "Muthithi Road", "Saturday", "confirmed"),
  demo("DEMO-1003", 26, "Njeri Kamau", "0733 444 303", "weekly", 1, "Karen", "Karen Road, near the shops", "Saturday", "out_for_delivery", "Leave with the askari if out."),
  demo("DEMO-1002", 50, "Kevin Ochieng", "0701 222 404", "tray", 3, "Lavington", "James Gichuru Road", "Wednesday", "delivered"),
  demo("DEMO-1001", 74, "Fatuma Hassan", "0745 111 505", "half-tray", 2, "Runda", "Runda Grove", "Saturday", "delivered", "White shells if possible."),
];

type Mem = { orders: Order[]; seq: number };
const g = globalThis as unknown as { __farmOrders?: Mem };
const mem = (): Mem => (g.__farmOrders ??= { orders: seed(), seq: 1006 });

/* ---------------- Supabase REST adapter ---------------- */
type Row = Record<string, unknown>;
const sb = (path: string, init: RequestInit = {}) => {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY!;
  return fetch(process.env.SUPABASE_URL!.replace(/\/+$/, "") + "/rest/v1/" + path, {
    ...init,
    cache: "no-store",
    headers: { apikey: key, Authorization: "Bearer " + key, "Content-Type": "application/json", ...(init.headers ?? {}) },
  });
};
const fromRow = (r: Row): Order => ({
  id: String(r.id),
  createdAt: String(r.created_at),
  name: String(r.name),
  phone: String(r.phone),
  email: (r.email as string) ?? null,
  productId: String(r.product_id),
  productName: String(r.product_name),
  option: (r.option as string) ?? null,
  quantity: Number(r.quantity),
  unitPrice: Number(r.unit_price),
  total: Number(r.total),
  area: String(r.area),
  address: (r.address as string) ?? null,
  deliveryDay: (r.delivery_day as string) ?? null,
  notes: (r.notes as string) ?? null,
  status: isStatus(r.status) ? r.status : "new",
  demo: !!r.demo,
});
const toRow = (o: Order): Row => ({
  id: o.id, created_at: o.createdAt, name: o.name, phone: o.phone, email: o.email ?? null, product_id: o.productId, product_name: o.productName,
  option: o.option ?? null, quantity: o.quantity, unit_price: o.unitPrice, total: o.total, area: o.area, address: o.address ?? null,
  delivery_day: o.deliveryDay ?? null, notes: o.notes ?? null, status: o.status, demo: !!o.demo,
});

/* ---------------- public API ---------------- */
export async function listOrders(): Promise<Order[]> {
  if (supabaseEnabled()) {
    const r = await sb("orders?select=*&order=created_at.desc&limit=1000");
    if (!r.ok) throw new Error("Supabase list failed: " + r.status);
    return ((await r.json()) as Row[]).map(fromRow);
  }
  return [...mem().orders].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export type NewOrder = Pick<Order, "name" | "phone" | "productId" | "quantity" | "area"> &
  Partial<Pick<Order, "id" | "email" | "option" | "address" | "deliveryDay" | "notes" | "status">>;

export async function addOrder(n: NewOrder): Promise<Order> {
  const p = productById(n.productId) ?? site.products.items[0];
  const qty = Math.max(1, Math.round(Number(n.quantity) || 1));
  const id = n.id && /^[A-Za-z0-9_-]{4,40}$/.test(n.id) ? n.id : "ORD-" + Date.now().toString(36).toUpperCase() + Math.random().toString(36).slice(2, 5).toUpperCase();
  const order: Order = {
    id,
    createdAt: new Date().toISOString(),
    name: n.name.trim().slice(0, 80),
    phone: n.phone.trim().slice(0, 30),
    email: n.email?.trim() || null,
    productId: p.id,
    productName: p.name,
    option: n.option ?? null,
    quantity: qty,
    unitPrice: p.price,
    total: p.price * qty,
    area: n.area,
    address: n.address?.trim() || null,
    deliveryDay: n.deliveryDay || null,
    notes: n.notes?.trim() || null,
    status: n.status && isStatus(n.status) ? n.status : "new",
  };
  if (supabaseEnabled()) {
    const r = await sb("orders?on_conflict=id", { method: "POST", headers: { Prefer: "resolution=ignore-duplicates,return=representation" }, body: JSON.stringify(toRow(order)) });
    if (!r.ok) throw new Error("Supabase insert failed: " + r.status);
    return order;
  }
  const m = mem();
  if (!m.orders.some((o) => o.id === id)) m.orders.push(order);
  return order;
}

export async function updateOrderStatus(id: string, status: OrderStatus): Promise<boolean> {
  if (supabaseEnabled()) {
    const r = await sb("orders?id=eq." + encodeURIComponent(id), { method: "PATCH", headers: { Prefer: "return=representation" }, body: JSON.stringify({ status }) });
    if (!r.ok) throw new Error("Supabase update failed: " + r.status);
    return ((await r.json()) as Row[]).length > 0;
  }
  const o = mem().orders.find((x) => x.id === id);
  if (!o) return false;
  o.status = status;
  return true;
}

/** Look up one order by id (case-insensitive). Used by the public buyer lookup, which also checks the phone. */
export async function getOrderById(id: string): Promise<Order | null> {
  const clean = id.trim();
  if (!/^[A-Za-z0-9_-]{3,40}$/.test(clean)) return null;
  if (supabaseEnabled()) {
    // ilike without wildcards = case-insensitive equality; ids only contain letters, digits and hyphens
    const r = await sb("orders?select=*&id=ilike." + encodeURIComponent(clean) + "&limit=1");
    if (!r.ok) throw new Error("Supabase lookup failed: " + r.status);
    const rows = ((await r.json()) as Row[]).map(fromRow);
    return rows[0] ?? null;
  }
  return mem().orders.find((o) => o.id.toLowerCase() === clean.toLowerCase()) ?? null;
}

/** Compare Kenyan phone numbers: ignore spaces, dashes and +, and treat 07../01.. and 2547../2541.. as the same (last 9 digits). */
export function phoneKey(phone: string): string {
  const d = String(phone ?? "").replace(/\D/g, "");
  return d.length >= 9 ? d.slice(-9) : d;
}
export const phonesMatch = (a: string, b: string) => {
  const ka = phoneKey(a), kb = phoneKey(b);
  return ka.length >= 7 && ka === kb;
};
