"use client";

import { useMemo, useState } from "react";
import { formatKes, type TenantOrder } from "@/lib/tenant-types";

export default function RiderDispatchPanel({
  tenantId,
  tenantName,
  orders,
  onOrdersMarkedDispatched,
  onNotify,
}: {
  tenantId: string;
  tenantName: string;
  orders: TenantOrder[];
  onOrdersMarkedDispatched: (orderIds: string[]) => void;
  onNotify: (msg: string) => void;
}) {
  const activeOrders = useMemo(
    () => orders.filter((o) => !["delivered", "cancelled"].includes(o.order_status)),
    [orders]
  );

  const [open, setOpen] = useState(false);
  const [riderName, setRiderName] = useState("Morning Rider");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [markDispatched, setMarkDispatched] = useState(true);
  const [creating, setCreating] = useState(false);
  const [sheetUrl, setSheetUrl] = useState("");
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");

  function handleOpen() {
    setSelectedIds(activeOrders.map((o) => o.id));
    setSheetUrl("");
    setError("");
    setOpen(true);
  }

  function toggleOrder(id: string) {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  async function createLink() {
    if (selectedIds.length === 0 || creating) return;
    setCreating(true);
    setError("");
    try {
      const r = await fetch("/api/admin/dispatch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tenantId,
          riderName: riderName.trim() || "Delivery Rider",
          orderIds: selectedIds,
          markDispatched,
        }),
      });
      const j = (await r.json().catch(() => ({}))) as { url?: string; error?: string };
      if (!r.ok || !j.url) throw new Error(j.error || "Could not create dispatch link.");
      setSheetUrl(j.url);
      if (markDispatched) onOrdersMarkedDispatched(selectedIds);
      onNotify(`Rider dispatch link created for ${selectedIds.length} ${selectedIds.length === 1 ? "order" : "orders"}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create dispatch link.");
    } finally {
      setCreating(false);
    }
  }

  async function copyUrl() {
    if (!sheetUrl) return;
    try {
      await navigator.clipboard.writeText(sheetUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  }

  const riderWaHref = sheetUrl
    ? `https://wa.me/?text=${encodeURIComponent(
        `Hi ${riderName.trim() || "Rider"}, here is today's ${tenantName} delivery route (${selectedIds.length} stops). Tap each stop to call or mark delivered:\n\n${sheetUrl}`
      )}`
    : "#";

  return (
    <div className="mb-5 rounded-3xl border border-brown/15 bg-white p-4 sm:p-5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-brown/55">
            Rider Delivery Sheet
          </p>
          <h3 className="font-display text-lg text-brown">
            One-Tap Rider Dispatch Link
          </h3>
          <p className="text-xs text-brown/70">
            Generate a login-free phone sheet grouped by estate so your rider can tap to call and mark stops delivered live.
          </p>
        </div>

        <button
          type="button"
          onClick={() => (open ? setOpen(false) : handleOpen())}
          disabled={activeOrders.length === 0}
          className="rounded-full bg-brown px-4 py-2.5 text-sm font-medium text-cream hover:bg-brown/90 cursor-pointer disabled:opacity-45"
        >
          {open ? "Close Sheet Builder" : `Create Rider Link (${activeOrders.length} active)`}
        </button>
      </div>

      {open && (
        <div className="mt-4 space-y-4 border-t border-brown/10 pt-4">
          <div className="flex flex-wrap items-center gap-3">
            <label className="text-xs font-medium text-brown/75">
              Rider name:
              <input
                type="text"
                value={riderName}
                onChange={(e) => setRiderName(e.target.value)}
                className="ml-2 rounded-full border border-brown/20 bg-cream/60 px-3 py-1.5 text-sm text-brown"
              />
            </label>
            <label className="inline-flex items-center gap-2 text-xs text-brown/80 cursor-pointer">
              <input
                type="checkbox"
                checked={markDispatched}
                onChange={(e) => setMarkDispatched(e.target.checked)}
              />
              Mark selected orders as Dispatched
            </label>
          </div>

          <div className="grid gap-2 sm:grid-cols-2">
            {activeOrders.map((o) => {
              const checked = selectedIds.includes(o.id);
              return (
                <label
                  key={o.id}
                  className={
                    "flex items-start gap-2.5 rounded-2xl border p-3 text-xs cursor-pointer transition-colors " +
                    (checked ? "border-brown bg-cream/80" : "border-brown/15 bg-white")
                  }
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleOrder(o.id)}
                    className="mt-0.5"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-brown">
                      {o.order_code} · {o.customer_name}
                    </p>
                    <p className="text-brown/70 truncate">
                      {o.delivery_address || "No address"} · {formatKes(o.total_kes)}
                    </p>
                  </div>
                </label>
              );
            })}
          </div>

          {error && <p className="text-xs text-red-700">{error}</p>}

          {!sheetUrl ? (
            <button
              type="button"
              disabled={selectedIds.length === 0 || creating}
              onClick={createLink}
              className="rounded-full bg-yolk px-5 py-2.5 text-sm font-semibold text-brown hover:brightness-95 cursor-pointer disabled:opacity-50"
            >
              {creating ? "Generating link…" : `Generate Link for ${selectedIds.length} Stops`}
            </button>
          ) : (
            <div className="rounded-2xl border border-emerald-700/25 bg-emerald-50 p-4 space-y-3">
              <p className="text-xs font-medium text-emerald-950">
                Rider link ready (valid 36 hours, no login needed):
              </p>
              <p className="break-all rounded-xl bg-white px-3 py-2 font-mono text-xs text-brown border border-emerald-700/15">
                {sheetUrl}
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={copyUrl}
                  className="rounded-full bg-brown px-4 py-2 text-xs font-medium text-cream cursor-pointer"
                >
                  {copied ? "Copied!" : "Copy Rider Link"}
                </button>
                <a
                  href={riderWaHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center rounded-full bg-emerald-700 px-4 py-2 text-xs font-semibold text-white no-underline hover:bg-emerald-800"
                >
                  Send to Rider on WhatsApp
                </a>
                <a
                  href={sheetUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center rounded-full border border-brown/25 bg-white px-4 py-2 text-xs font-medium text-brown no-underline"
                >
                  Preview Sheet
                </a>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
