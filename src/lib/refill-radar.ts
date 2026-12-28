import type { DeliveryZone, TenantOrder } from "@/lib/tenant-types";

export interface RefillCandidate {
  key: string;
  customerName: string;
  customerPhone: string;
  orderCount: number;
  lastOrderAt: string;
  daysSinceLast: number;
  expectedCadenceDays: number;
  status: "due_now" | "due_soon" | "on_track";
  usualItemName: string;
  usualItemSku: string;
  usualQty: number;
  usualZoneId: string | null;
  usualZoneName: string;
  usualAddress: string;
  totalSpentKes: number;
}

export function normalizeKePhone(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits.startsWith("254") && digits.length >= 12) return digits.slice(0, 12);
  if (digits.startsWith("0") && digits.length >= 10) return "254" + digits.slice(1, 10);
  if ((digits.startsWith("7") || digits.startsWith("1")) && digits.length >= 9) return "254" + digits.slice(0, 9);
  return digits;
}

export function buildRefillRadar(orders: TenantOrder[], zones: DeliveryZone[]): RefillCandidate[] {
  const zoneById = new Map(zones.map((z) => [z.id, z.name]));
  const groups = new Map<string, TenantOrder[]>();

  for (const order of orders) {
    if (order.order_status === "cancelled") continue;
    const phoneKey = normalizeKePhone(order.customer_phone || "");
    const key = phoneKey || order.customer_name.trim().toLowerCase();
    if (!key || key === "254700000000") continue;
    const list = groups.get(key) ?? [];
    list.push(order);
    groups.set(key, list);
  }

  const nowMs = Date.now();
  const candidates: RefillCandidate[] = [];

  for (const [key, list] of groups.entries()) {
    list.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
    const latest = list[0];
    const lastMs = new Date(latest.created_at).getTime();
    const daysSinceLast = Math.max(0, Math.floor((nowMs - lastMs) / 86_400_000));

    // Average interval between orders if repeat buyer, otherwise 7-day default for fresh eggs/water
    let expectedCadenceDays = 7;
    if (list.length >= 2) {
      const oldestMs = new Date(list[list.length - 1].created_at).getTime();
      const spanDays = Math.max(1, (lastMs - oldestMs) / 86_400_000);
      expectedCadenceDays = Math.max(3, Math.min(30, Math.round(spanDays / (list.length - 1))));
    }

    const firstItem = Array.isArray(latest.items) && latest.items.length > 0 ? latest.items[0] : null;
    const totalSpentKes = list.reduce((sum, o) => sum + (Number(o.total_kes) || 0), 0);

    let status: RefillCandidate["status"] = "on_track";
    if (daysSinceLast >= expectedCadenceDays) status = "due_now";
    else if (daysSinceLast >= Math.max(1, expectedCadenceDays - 2)) status = "due_soon";

    candidates.push({
      key,
      customerName: latest.customer_name,
      customerPhone: latest.customer_phone,
      orderCount: list.length,
      lastOrderAt: latest.created_at,
      daysSinceLast,
      expectedCadenceDays,
      status,
      usualItemName: firstItem?.name ?? "Full Tray (30 Eggs)",
      usualItemSku: firstItem?.sku ?? "full-tray",
      usualQty: firstItem?.qty ?? 1,
      usualZoneId: latest.delivery_zone_id ?? null,
      usualZoneName: latest.delivery_zone_id ? (zoneById.get(latest.delivery_zone_id) ?? "") : "",
      usualAddress: latest.delivery_address ?? "",
      totalSpentKes,
    });
  }

  const rank = { due_now: 0, due_soon: 1, on_track: 2 };
  candidates.sort((a, b) => rank[a.status] - rank[b.status] || b.daysSinceLast - a.daysSinceLast);
  return candidates;
}

export function buildTwoTapReorderUrl(origin: string, c: RefillCandidate): string {
  const base = origin.replace(/\/$/, "");
  const params = new URLSearchParams();
  params.set("reorder", "1");
  if (c.usualItemSku) params.set("item", c.usualItemSku);
  params.set("qty", String(Math.max(1, Math.min(50, c.usualQty))));
  if (c.customerName) params.set("name", c.customerName);
  if (c.customerPhone) params.set("phone", c.customerPhone);
  if (c.usualZoneId) params.set("zone", c.usualZoneId);
  if (c.usualAddress) params.set("address", c.usualAddress);
  return `${base}/?${params.toString()}#order`;
}

export function buildRefillWhatsAppLink(origin: string, tenantName: string, c: RefillCandidate): string {
  const phone = normalizeKePhone(c.customerPhone);
  const reorderUrl = buildTwoTapReorderUrl(origin, c);
  const firstName = c.customerName.trim().split(/\s+/)[0] || "there";
  const text = [
    `Hi ${firstName}! Hope you're well.`,
    `Fresh harvest is ready at ${tenantName} — would you like your usual ${c.usualQty} × ${c.usualItemName} on our next delivery run?`,
    `Tap here to confirm in 2 taps (already pre-filled for you):`,
    reorderUrl,
  ].join("\n\n");
  return `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
}
