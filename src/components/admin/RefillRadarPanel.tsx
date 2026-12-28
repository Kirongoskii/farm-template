"use client";

import { useMemo, useState } from "react";
import { formatKes, type DeliveryZone, type TenantOrder } from "@/lib/tenant-types";
import {
  buildRefillRadar,
  buildRefillWhatsAppLink,
  buildTwoTapReorderUrl,
} from "@/lib/refill-radar";

export default function RefillRadarPanel({
  tenantName,
  orders,
  zones,
}: {
  tenantName: string;
  orders: TenantOrder[];
  zones: DeliveryZone[];
}) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const candidates = useMemo(() => buildRefillRadar(orders, zones), [orders, zones]);
  const origin = typeof window !== "undefined" ? window.location.origin : "https://farm-template-origin-technologies1.vercel.app";

  const dueCount = candidates.filter((c) => c.status === "due_now" || c.status === "due_soon").length;

  async function copyReorderLink(key: string, url: string) {
    try {
      await navigator.clipboard.writeText(url);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      // ignore
    }
  }

  return (
    <section className="mb-6 rounded-3xl border border-brown/15 bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-brown/55">
            Smart Refill Radar · 2-Tap Reorder
          </p>
          <h3 className="font-display text-xl text-brown">
            Customers due for their next trays
          </h3>
          <p className="mt-0.5 text-xs text-brown/70">
            Tracks each customer&apos;s order rhythm and builds a personal 2-tap reorder link pre-filled with their usual items and delivery area.
          </p>
        </div>
        <span className="rounded-full bg-yolk/35 px-3.5 py-1.5 text-xs font-semibold text-brown">
          {dueCount} due soon or now
        </span>
      </div>

      {candidates.length === 0 ? (
        <p className="mt-4 rounded-2xl bg-cream/60 p-4 text-xs text-brown/70">
          No customer orders yet. Once orders arrive, repeat buyers and 2-tap refill links appear here automatically.
        </p>
      ) : (
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {candidates.slice(0, 12).map((c) => {
            const reorderUrl = buildTwoTapReorderUrl(origin, c);
            const waUrl = buildRefillWhatsAppLink(origin, tenantName, c);
            const badge =
              c.status === "due_now"
                ? { label: "Due Now", cls: "bg-amber-100 text-amber-950" }
                : c.status === "due_soon"
                  ? { label: "Due Soon", cls: "bg-yolk/35 text-brown" }
                  : { label: "On Track", cls: "bg-emerald-100 text-emerald-900" };

            return (
              <div
                key={c.key}
                className="rounded-2xl border border-brown/15 bg-cream/45 p-4 flex flex-col justify-between gap-3"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-display text-base text-brown">{c.customerName}</p>
                      <p className="text-xs text-brown/65">
                        {c.customerPhone} {c.usualZoneName ? `· ${c.usualZoneName}` : ""}
                      </p>
                    </div>
                    <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${badge.cls}`}>
                      {badge.label}
                    </span>
                  </div>

                  <p className="mt-2 text-xs text-brown/85">
                    Usual: <strong>{c.usualQty} × {c.usualItemName}</strong>
                  </p>
                  <p className="mt-0.5 text-[11px] text-brown/65">
                    {c.orderCount} {c.orderCount === 1 ? "order" : "orders"} ({formatKes(c.totalSpentKes)}) ·{" "}
                    {c.daysSinceLast === 0 ? "Ordered today" : `${c.daysSinceLast}d ago`} · every ~{c.expectedCadenceDays}d
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <a
                    href={waUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex flex-1 items-center justify-center rounded-full bg-emerald-700 px-3 py-2 text-xs font-semibold text-white no-underline hover:bg-emerald-800"
                  >
                    WhatsApp Refill Nudge
                  </a>
                  <button
                    type="button"
                    onClick={() => copyReorderLink(c.key, reorderUrl)}
                    className="rounded-full border border-brown/20 bg-white px-3 py-2 text-xs font-medium text-brown hover:bg-cream cursor-pointer"
                  >
                    {copiedKey === c.key ? "Copied!" : "Copy 2-Tap Link"}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
