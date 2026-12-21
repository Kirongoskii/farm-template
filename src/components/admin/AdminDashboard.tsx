"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { site, formatPrice, optionLabel } from "@/config/site";
import { ORDER_STATUSES, STATUS_LABEL, type Order, type OrderStatus } from "@/lib/orders";
import { readLocalOrders, readLocalStatuses, saveLocalOrder, saveLocalStatus, waDigits } from "@/lib/orders-client";

const statusStyle: Record<OrderStatus, string> = {
  new: "bg-accent text-brown",
  confirmed: "bg-[#d9e8c8] text-[#2d4a1c]",
  out_for_delivery: "bg-[#d6e4f0] text-[#1d3d5c]",
  delivered: "bg-brown text-cream",
  cancelled: "bg-[#f1d6d3] text-[#7a241d]",
};

const trays = (o: Order) => (o.productId === "half-tray" ? 0.5 : 1) * o.quantity;

const when = (iso: string) => {
  const d = new Date(iso);
  return isNaN(d.getTime()) ? "" : d.toLocaleString("en-KE", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Africa/Nairobi" });
};

function confirmText(o: Order) {
  return "Hello " + o.name + ", this is " + site.name + ". Your order " + o.id + " (" + o.quantity + " × " + o.productName + ", " + formatPrice(o.total) + ") for delivery to " + o.area + (o.deliveryDay ? " on " + o.deliveryDay : "") + " is " + STATUS_LABEL[o.status].toLowerCase() + ". Thank you!";
}

const csvCell = (v: unknown) => { const s = v == null ? "" : String(v); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };

export default function AdminDashboard({ locked, storage }: { locked: boolean; storage: "supabase" | "memory" }) {
  const [server, setServer] = useState<Order[]>([]);
  const [local, setLocal] = useState<Order[]>([]);
  const [overrides, setOverrides] = useState<Record<string, OrderStatus>>({});
  const [loaded, setLoaded] = useState(false);
  const [filter, setFilter] = useState<OrderStatus | "all">("all");
  const [q, setQ] = useState("");
  const [error, setError] = useState("");
  const [webhookOn, setWebhookOn] = useState<boolean | null>(null);
  const [testState, setTestState] = useState<"idle" | "sending" | "ok" | "fail">("idle");
  const [testMsg, setTestMsg] = useState("");

  const load = useCallback(async () => {
    setLocal(readLocalOrders());
    setOverrides(readLocalStatuses());
    try {
      const r = await fetch("/api/orders", { cache: "no-store" });
      if (r.status === 401) { location.reload(); return; }
      const j = (await r.json()) as { orders?: Order[]; error?: string; webhookConfigured?: boolean };
      setWebhookOn(!!j.webhookConfigured);
      if (!r.ok) throw new Error(j.error || "Could not load orders");
      const orders = j.orders ?? [];
      setServer(orders);
      // push browser-only orders (placed on this device, recorded by another serverless instance) up to the server
      const missing = readLocalOrders().filter((l) => !orders.some((s) => s.id === l.id));
      for (const m of missing) {
        await fetch("/api/orders", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({
          orderId: m.id, name: m.name, phone: m.phone, email: m.email ?? "", productId: m.productId, option: m.option ?? "", quantity: m.quantity,
          area: m.area, address: m.address ?? "", deliveryDay: m.deliveryDay ?? "", message: m.notes ?? "", contactVia: "whatsapp",
        }) }).catch(() => {});
      }
      setError("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load orders");
    }
    setLoaded(true);
  }, []);

  useEffect(() => {
    const t = setTimeout(load, 0);
    const onFocus = () => load();
    window.addEventListener("focus", onFocus);
    return () => { clearTimeout(t); window.removeEventListener("focus", onFocus); };
  }, [load]);

  const orders = useMemo(() => {
    const map = new Map<string, Order>();
    for (const o of server) map.set(o.id, o);
    for (const o of local) if (!map.has(o.id)) map.set(o.id, o);
    return [...map.values()]
      .map((o) => (overrides[o.id] && overrides[o.id] !== o.status ? { ...o, status: overrides[o.id] } : o))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [server, local, overrides]);

  const kpis = useMemo(() => {
    const live = orders.filter((o) => o.status !== "cancelled");
    return {
      total: orders.length,
      pending: orders.filter((o) => o.status === "new").length,
      trays: live.reduce((s, o) => s + trays(o), 0),
      revenue: live.reduce((s, o) => s + o.total, 0),
    };
  }, [orders]);

  const shown = useMemo(() => {
    const s = q.trim().toLowerCase();
    const digits = s.replace(/\D/g, "");
    return orders.filter((o) => (filter === "all" || o.status === filter) && (!s || o.name.toLowerCase().includes(s) || o.area.toLowerCase().includes(s) || (digits && o.phone.replace(/\D/g, "").includes(digits)) || o.id.toLowerCase().includes(s)));
  }, [orders, filter, q]);

  const counts = useMemo(() => {
    const c: Record<string, number> = { all: orders.length };
    for (const s of ORDER_STATUSES) c[s] = orders.filter((o) => o.status === s).length;
    return c;
  }, [orders]);

  async function setStatus(o: Order, status: OrderStatus) {
    setOverrides((m) => ({ ...m, [o.id]: status }));
    setServer((list) => list.map((x) => (x.id === o.id ? { ...x, status } : x)));
    if (storage === "memory") saveLocalStatus(o.id, status);
    if (local.some((l) => l.id === o.id)) saveLocalOrder({ ...o, status });
    await fetch("/api/orders/" + encodeURIComponent(o.id), { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status }) }).catch(() => {});
  }

  function exportCsv() {
    const head = ["Order ID", "Created", "Name", "Phone", "Area", "Address", "Delivery day", "Product", "Shell", "Quantity", "Total (KSh)", "Notes", "Status", "Demo"];
    const rows = shown.map((o) => [o.id, o.createdAt, o.name, o.phone, o.area, o.address, o.deliveryDay, o.productName, o.option, o.quantity, o.total, o.notes, STATUS_LABEL[o.status], o.demo ? "yes" : "no"]);
    const csv = "\uFEFF" + [head, ...rows].map((r) => r.map(csvCell).join(",")).join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "orders-" + new Date().toISOString().slice(0, 10) + ".csv";
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async function sendTestEvent() {
    setTestState("sending"); setTestMsg("");
    try {
      const r = await fetch("/api/admin/webhook-test", { method: "POST" });
      const j = (await r.json().catch(() => ({}))) as { ok?: boolean; status?: number | null; signed?: boolean; error?: string };
      if (r.ok && j.ok) { setTestState("ok"); setTestMsg("Test event delivered" + (j.signed ? " (signed)" : "") + "."); }
      else { setTestState("fail"); setTestMsg(j.error || "The webhook did not respond."); }
    } catch { setTestState("fail"); setTestMsg("Could not send the test event."); }
  }

  async function signOut() { await fetch("/api/admin/login", { method: "DELETE" }); location.reload(); }

  const itemOptionLabel = (productId: string, id?: string | null) => optionLabel(productId, id);

  return (
    <div className="min-h-dvh pb-28 pt-[calc(var(--nav-h)+28px)]" data-admin>
      <div className="wrap">
        {!locked && (
          <p data-admin-demo className="mb-5 rounded-xl border border-brown/15 bg-accent/30 px-4 py-2.5 text-[14px]">
            Demo mode — set <code className="font-mono">ADMIN_PASSWORD</code> in Vercel env vars to lock this page for a live client.
            {storage === "memory" ? " Orders are kept in demo storage; connect Supabase to keep them permanently." : ""}
          </p>
        )}
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="label text-brown-soft">{site.name} · Admin</p>
            <h1 className="mt-1 font-display text-[clamp(34px,5vw,56px)] leading-none">Orders</h1>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={load} className="min-h-[42px] rounded-full border-[1.5px] border-brown px-4 text-[14px] font-semibold hover:bg-brown hover:text-cream">Refresh</button>
            <button type="button" data-admin-export onClick={exportCsv} className="min-h-[42px] rounded-full bg-brown px-4 text-[14px] font-semibold text-cream">Export CSV</button>
            {locked && <button type="button" onClick={signOut} className="min-h-[42px] rounded-full px-3 text-[14px] underline">Sign out</button>}
          </div>
        </div>

        {webhookOn !== null && (
          <div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-2 text-[13.5px]" data-admin-automations>
            <span className="label text-brown-soft">Automations</span>
            <span data-webhook-badge={webhookOn ? "connected" : "off"} className={"inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-semibold " + (webhookOn ? "bg-[#d9e8c8] text-[#2d4a1c]" : "border border-brown/25 text-brown-soft")}>
              <span className={"h-2 w-2 rounded-full " + (webhookOn ? "bg-[#3f7d20]" : "bg-brown/30")} aria-hidden="true" />
              {webhookOn ? "Webhook connected" : "Not configured — set AUTOMATION_WEBHOOK_URL"}
            </span>
            {webhookOn && (
              <button type="button" data-webhook-test onClick={sendTestEvent} disabled={testState === "sending"} className="min-h-[34px] rounded-full border-[1.5px] border-brown px-3.5 text-[13px] font-semibold hover:bg-brown hover:text-cream disabled:opacity-60">
                {testState === "sending" ? "Sending…" : "Send test event"}
              </button>
            )}
            {testMsg && <span role="status" data-webhook-test-result={testState} className={testState === "fail" ? "text-[#b3261e]" : "text-brown-soft"}>{testMsg}</span>}
          </div>
        )}

        <div className="mt-6 grid grid-cols-2 gap-3 min-[901px]:grid-cols-4" data-admin-kpis>
          {[
            ["Total orders", String(kpis.total)],
            ["Pending / new", String(kpis.pending)],
            ["Total trays", String(Math.round(kpis.trays * 10) / 10)],
            ["Estimated revenue", formatPrice(kpis.revenue)],
          ].map(([label, value]) => (
            <div key={label} className="rounded-2xl border border-line bg-white/50 p-4">
              <p className="label text-[11px] text-brown-soft">{label}</p>
              <p className="mt-1 font-display text-[clamp(26px,3vw,38px)] leading-none" data-kpi={label}>{value}</p>
            </div>
          ))}
        </div>

        <div className="mt-6 flex flex-col gap-3 min-[761px]:flex-row min-[761px]:items-center min-[761px]:justify-between">
          <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1" role="group" aria-label="Filter by status">
            {(["all", ...ORDER_STATUSES] as const).map((s) => (
              <button key={s} type="button" data-admin-filter={s} aria-pressed={filter === s} onClick={() => setFilter(s)}
                className={"min-h-[38px] shrink-0 rounded-full border-[1.5px] px-3.5 text-[13.5px] font-medium transition-colors " + (filter === s ? "border-brown bg-brown text-cream" : "border-brown/30 hover:bg-accent/40")}>
                {s === "all" ? "All" : STATUS_LABEL[s]} <span className="opacity-70">{counts[s] ?? 0}</span>
              </button>
            ))}
          </div>
          <div className="min-[761px]:w-[300px]">
            <label htmlFor="admin-search" className="sr-only">Search orders</label>
            <input id="admin-search" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, phone or area" className="w-full rounded-full border-[1.5px] border-line bg-white/70 px-4 py-2.5 text-[16px] outline-none focus:border-brown" />
          </div>
        </div>

        {error && <p role="alert" className="mt-4 text-[14px] text-[#b3261e]">{error}</p>}

        <div className="mt-5 grid gap-3" data-admin-list>
          {loaded && shown.length === 0 && <p className="rounded-2xl border border-line bg-white/40 p-6 text-brown-soft">No orders match.</p>}
          {shown.map((o) => (
            <article key={o.id} data-order-id={o.id} data-order-status={o.status} className="rounded-2xl border border-line bg-white/55 p-4 min-[761px]:p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-[12.5px] text-brown-soft">{o.id}</span>
                    {o.demo && <span className="rounded-full border border-brown/30 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide">Demo</span>}
                    <span className={"rounded-full px-2.5 py-0.5 text-[12px] font-semibold " + statusStyle[o.status]}>{STATUS_LABEL[o.status]}</span>
                  </div>
                  <h2 className="mt-1 font-display text-[22px] leading-tight">{o.name}</h2>
                  <p className="text-[14px] text-brown-soft"><a href={"tel:" + o.phone.replace(/[^\d+]/g, "")} className="no-underline hover:underline">{o.phone}</a> · {when(o.createdAt)}</p>
                </div>
                <p className="font-mono text-[17px] font-medium">{formatPrice(o.total)}</p>
              </div>
              <dl className="mt-3 grid gap-x-6 gap-y-1.5 text-[14.5px] min-[761px]:grid-cols-2">
                <div><dt className="inline text-brown-soft">Items: </dt><dd className="inline">{o.quantity} × {o.productName}{itemOptionLabel(o.productId, o.option) ? " (" + itemOptionLabel(o.productId, o.option) + ")" : ""} · {formatPrice(o.unitPrice)} each</dd></div>
                <div><dt className="inline text-brown-soft">Delivery: </dt><dd className="inline">{o.area}{o.address ? ", " + o.address : ""}</dd></div>
                <div><dt className="inline text-brown-soft">Preferred day: </dt><dd className="inline">{o.deliveryDay || "—"}</dd></div>
                {o.notes && <div><dt className="inline text-brown-soft">Notes: </dt><dd className="inline">{o.notes}</dd></div>}
              </dl>
              <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-line pt-3">
                <label className="sr-only" htmlFor={"st-" + o.id}>Status for {o.name}</label>
                <select id={"st-" + o.id} data-admin-status value={o.status} onChange={(e) => setStatus(o, e.target.value as OrderStatus)} className="min-h-[40px] rounded-full border-[1.5px] border-brown/40 bg-white/70 px-3 text-[14px]">
                  {ORDER_STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
                </select>
                <a data-admin-wa href={"https://wa.me/" + waDigits(o.phone) + "?text=" + encodeURIComponent(confirmText(o))} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-[40px] items-center rounded-full bg-[#25D366] px-4 text-[14px] font-semibold text-white no-underline">Message on WhatsApp</a>
              </div>
            </article>
          ))}
        </div>
        <p className="mt-8 text-[13px] text-brown-soft">
          {storage === "supabase" ? "Stored in Supabase." : "Demo storage: seeded demo orders plus orders from this browser."} <Link href="/" className="underline">Back to the site</Link>
          
        </p>
      </div>
    </div>
  );
}
