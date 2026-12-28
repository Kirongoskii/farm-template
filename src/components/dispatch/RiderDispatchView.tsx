"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { formatKes } from "@/lib/tenant-types";
import { normalizeKePhone } from "@/lib/refill-radar";

interface DispatchStop {
  id: string;
  order_code: string;
  customer_name: string;
  customer_phone: string;
  delivery_address: string | null;
  zone_name: string;
  items: { name: string; qty: number; unit_price_kes: number }[];
  total_kes: number;
  payment_status: string;
  order_status: string;
  notes: string | null;
}

interface DispatchPayload {
  sheet: {
    id: string;
    riderName: string;
    dispatchDate: string;
    status: string;
    expiresAt: string;
  };
  tenant: {
    name: string;
    whatsappNumber: string | null;
  };
  stops: DispatchStop[];
}

export default function RiderDispatchView({ token }: { token: string }) {
  const [data, setData] = useState<DispatchPayload | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch(`/api/dispatch/${encodeURIComponent(token)}`, { cache: "no-store" })
      .then(async (r) => {
        const j = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(j.error || "Could not load dispatch sheet.");
        return j as DispatchPayload;
      })
      .then((payload) => {
        if (active) setData(payload);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : "Could not load dispatch sheet.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [token]);

  const grouped = useMemo(() => {
    if (!data) return [];
    const map = new Map<string, DispatchStop[]>();
    for (const stop of data.stops) {
      const list = map.get(stop.zone_name) ?? [];
      list.push(stop);
      map.set(stop.zone_name, list);
    }
    return [...map.entries()].sort((a, b) => a[0].localeCompare(b[0]));
  }, [data]);

  const deliveredCount = useMemo(
    () => (data?.stops ?? []).filter((s) => s.order_status === "delivered").length,
    [data]
  );
  const totalCount = data?.stops.length ?? 0;

  async function toggleDelivered(stop: DispatchStop) {
    if (busyId) return;
    const nextDelivered = stop.order_status !== "delivered";
    setBusyId(stop.id);
    try {
      const r = await fetch(`/api/dispatch/${encodeURIComponent(token)}/deliver`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId: stop.id, delivered: nextDelivered }),
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || "Could not update delivery status.");
      setData((prev) =>
        prev
          ? {
              ...prev,
              stops: prev.stops.map((s) =>
                s.id === stop.id ? { ...s, order_status: nextDelivered ? "delivered" : "dispatched" } : s
              ),
            }
          : prev
      );
    } catch (err) {
      alert(err instanceof Error ? err.message : "Could not update stop.");
    } finally {
      setBusyId(null);
    }
  }

  if (loading) {
    return (
      <main className="min-h-dvh bg-cream px-4 py-12 text-brown flex items-center justify-center">
        <p className="text-sm text-brown/70">Loading rider delivery sheet…</p>
      </main>
    );
  }

  if (error || !data) {
    return (
      <main className="min-h-dvh bg-cream px-4 py-16 text-brown flex items-center justify-center">
        <div className="max-w-md rounded-3xl border border-brown/15 bg-white p-8 text-center shadow-sm">
          <p className="font-mono text-xs uppercase tracking-widest text-brown/55">Rider Dispatch</p>
          <h1 className="mt-2 font-display text-2xl">{error || "Dispatch sheet unavailable"}</h1>
          <p className="mt-2 text-sm text-brown/70">
            Ask the farm owner for a fresh dispatch link if today&apos;s delivery run has been updated.
          </p>
          <Link
            href="/"
            className="mt-6 inline-flex rounded-full bg-brown px-5 py-2.5 text-sm font-medium text-cream no-underline"
          >
            Back to Storefront
          </Link>
        </div>
      </main>
    );
  }

  const pct = totalCount > 0 ? Math.round((deliveredCount / totalCount) * 100) : 0;

  return (
    <main className="min-h-dvh bg-cream text-brown pb-16">
      <header className="sticky top-0 z-30 border-b border-brown/10 bg-brown text-cream">
        <div className="mx-auto max-w-2xl px-4 py-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-yolk">
                {data.tenant.name} · Rider Run
              </p>
              <h1 className="font-display text-xl leading-tight">
                {data.sheet.riderName} ({data.sheet.dispatchDate})
              </h1>
            </div>
            <div className="rounded-full bg-cream/15 px-3.5 py-1.5 text-xs font-medium">
              {deliveredCount} / {totalCount} delivered
            </div>
          </div>
          <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-cream/15">
            <div
              className="h-full rounded-full bg-yolk transition-all duration-300"
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-2xl px-4 pt-6 space-y-6">
        {totalCount > 0 && deliveredCount === totalCount && (
          <div className="rounded-2xl border border-emerald-700/20 bg-emerald-50 p-4 text-emerald-950">
            <p className="font-medium text-sm">All stops delivered!</p>
            <p className="mt-0.5 text-xs text-emerald-900/80">
              Every customer&apos;s live order tracker and the owner portal have been updated automatically.
            </p>
          </div>
        )}

        {grouped.map(([zoneName, stops]) => (
          <section key={zoneName} className="space-y-3">
            <div className="flex items-center justify-between border-b border-brown/15 pb-1.5">
              <h2 className="font-display text-lg text-brown">{zoneName}</h2>
              <span className="font-mono text-xs text-brown/60">
                {stops.length} {stops.length === 1 ? "stop" : "stops"}
              </span>
            </div>

            {stops.map((stop) => {
              const isDone = stop.order_status === "delivered";
              const isPaid = stop.payment_status === "paid_verified";
              const waPhone = normalizeKePhone(stop.customer_phone);

              return (
                <article
                  key={stop.id}
                  className={
                    "rounded-2xl border p-4 shadow-sm transition-colors " +
                    (isDone
                      ? "border-emerald-700/25 bg-emerald-50/70"
                      : "border-brown/15 bg-white")
                  }
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="font-mono text-[11px] uppercase tracking-wider text-brown/55">
                        {stop.order_code}
                      </p>
                      <h3 className="font-display text-lg text-brown">{stop.customer_name}</h3>
                      {stop.delivery_address && (
                        <p className="text-sm text-brown/75">{stop.delivery_address}</p>
                      )}
                    </div>

                    <span
                      className={
                        "rounded-full px-3 py-1 text-xs font-medium " +
                        (isPaid
                          ? "bg-emerald-100 text-emerald-900"
                          : "bg-amber-100 text-amber-950")
                      }
                    >
                      {isPaid
                        ? `Paid M-Pesa · ${formatKes(stop.total_kes)}`
                        : `Collect ${formatKes(stop.total_kes)}`}
                    </span>
                  </div>

                  <ul className="mt-3 space-y-1 rounded-xl bg-cream/70 px-3 py-2 text-sm text-brown">
                    {(stop.items ?? []).map((it, idx) => (
                      <li key={idx} className="flex justify-between gap-2">
                        <span>
                          <strong>{it.qty} ×</strong> {it.name}
                        </span>
                      </li>
                    ))}
                  </ul>

                  {stop.notes && (
                    <p className="mt-2 text-xs text-brown/70">Note: {stop.notes}</p>
                  )}

                  <div className="mt-4 flex flex-wrap items-center gap-2">
                    <a
                      href={`tel:${stop.customer_phone}`}
                      className="inline-flex flex-1 min-w-[110px] items-center justify-center rounded-full border border-brown/20 bg-cream px-3.5 py-2.5 text-sm font-medium text-brown no-underline hover:bg-brown/5"
                    >
                      Call Customer
                    </a>
                    {waPhone && (
                      <a
                        href={`https://wa.me/${waPhone}?text=${encodeURIComponent(
                          `Hello ${stop.customer_name}, I'm on the way with your ${data.tenant.name} order (${stop.order_code}).`
                        )}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-center rounded-full border border-emerald-700/25 bg-emerald-50 px-3.5 py-2.5 text-sm font-medium text-emerald-900 no-underline hover:bg-emerald-100"
                      >
                        WhatsApp
                      </a>
                    )}
                    <button
                      type="button"
                      disabled={busyId === stop.id}
                      onClick={() => toggleDelivered(stop)}
                      className={
                        "inline-flex flex-[1.4] min-w-[150px] items-center justify-center rounded-full px-4 py-2.5 text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60 " +
                        (isDone
                          ? "border border-emerald-700/30 bg-white text-emerald-900 hover:bg-emerald-100"
                          : "bg-yolk text-brown hover:brightness-95")
                      }
                    >
                      {busyId === stop.id
                        ? "Saving…"
                        : isDone
                          ? "✓ Delivered (Undo)"
                          : "Mark Delivered"}
                    </button>
                  </div>
                </article>
              );
            })}
          </section>
        ))}
      </div>
    </main>
  );
}
