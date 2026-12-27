"use client";
import Link from "next/link";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { site, formatPrice, waLink, optionLabel } from "@/config/site";
import { Button, buttonClass } from "@/components/ui/Button";
import { readMyOrders, saveMyOrder, removeMyOrder, readLocalOrders } from "@/lib/orders-client";
import MpesaPayPanel from "@/components/orders/MpesaPayPanel";
import type { OrderStatus } from "@/lib/orders";

type BuyerOrder = {
  id: string;
  createdAt: string;
  status: OrderStatus;
  name: string;
  productName: string;
  option?: string | null;
  quantity: number;
  unitPrice: number;
  total: number;
  area: string;
  deliveryDay?: string | null;
  notes?: string | null;
};

const STEPS: { key: OrderStatus; label: string }[] = [
  { key: "new", label: "Order received" },
  { key: "confirmed", label: "Confirmed" },
  { key: "out_for_delivery", label: "Out for delivery" },
  { key: "delivered", label: "Delivered" },
];
const STATUS_TEXT: Record<OrderStatus, string> = {
  new: "Order received",
  confirmed: "Confirmed",
  out_for_delivery: "Out for delivery",
  delivered: "Delivered",
  cancelled: "Cancelled",
};
const isPending = (s: OrderStatus) => s === "new" || s === "confirmed" || s === "out_for_delivery";

const fmtDate = (iso: string) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "" : d.toLocaleString("en-KE", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit", timeZone: "Africa/Nairobi" }) + " EAT";
};

async function lookup(lookups: { id: string; phone: string }[]): Promise<BuyerOrder[]> {
  const out: BuyerOrder[] = [];
  for (let i = 0; i < lookups.length; i += 20) {
    const r = await fetch("/api/orders/lookup", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ lookups: lookups.slice(i, i + 20) }),
      cache: "no-store",
    });
    const j = (await r.json().catch(() => ({}))) as { ok?: boolean; orders?: BuyerOrder[]; error?: string };
    if (!r.ok || !j.ok) throw new Error(j.error || "lookup failed");
    out.push(...(j.orders ?? []));
  }
  return out;
}

function Progress({ status }: { status: OrderStatus }) {
  if (status === "cancelled") {
    return <p className="mt-4 inline-flex rounded-full bg-[#b3261e]/10 px-3.5 py-1.5 text-[14px] font-semibold text-[#b3261e]" data-status-badge="cancelled">Cancelled</p>;
  }
  const idx = STEPS.findIndex((s) => s.key === status);
  return (
    <ol className="mt-5 grid grid-cols-4 gap-1.5" aria-label={"Status: " + STATUS_TEXT[status]} data-progress={status}>
      {STEPS.map((s, i) => {
        const done = i <= idx;
        const current = i === idx;
        return (
          <li key={s.key} className="flex flex-col gap-2" aria-current={current ? "step" : undefined}>
            <span className={"block h-1.5 rounded-full transition-colors " + (done ? "bg-accent" : "bg-brown/12")} />
            <span className={"flex flex-col items-start gap-1 text-[11.5px] leading-tight min-[420px]:flex-row min-[420px]:items-center min-[420px]:gap-1.5 min-[561px]:text-[13.5px] " + (current ? "font-semibold text-brown" : done ? "text-brown" : "text-brown/50")}>
              <span className={"grid h-4 w-4 shrink-0 place-items-center rounded-full text-[10px] " + (done ? "bg-brown text-cream" : "border border-brown/30")} aria-hidden="true">{done ? "✓" : ""}</span>
              <span className="[overflow-wrap:anywhere] min-[420px]:[overflow-wrap:normal]">{s.label}</span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}

function OrderCard({ o, phone, onRemove }: { o: BuyerOrder; phone?: string; onRemove?: (id: string) => void }) {
  const shell = optionLabel(undefined, o.option);
  const help = waLink("Hi " + site.name + ", I have a question about my order " + o.id + ".");
  const detail = (label: string, value: string) => (
    <div>
      <dt className="label text-brown-soft">{label}</dt>
      <dd className="mt-1 text-[15px]">{value}</dd>
    </div>
  );
  return (
    <article className="rounded-2xl border border-line bg-white/55 p-[clamp(18px,2.5vw,28px)] shadow-[inset_0_1px_0_rgba(255,255,255,.8)]" data-my-order={o.id} data-my-order-status={o.status}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="label text-brown-soft">Order ID</p>
          <p className="font-mono text-[19px] font-medium [overflow-wrap:anywhere]">{o.id}</p>
          <p className="mt-1 text-[13.5px] text-brown-soft">{fmtDate(o.createdAt)}</p>
        </div>
        <p className="font-mono text-[19px]">{formatPrice(o.total)}</p>
      </div>
      <Progress status={o.status} />
      <dl className="mt-5 grid grid-cols-2 gap-x-4 gap-y-3 min-[561px]:grid-cols-3">
        {detail("Items", o.productName + (shell ? " (" + shell + ")" : "") + " × " + o.quantity)}
        {detail("Delivery area", o.area)}
        {detail("Delivery day", o.deliveryDay || "To be confirmed")}
        {o.notes ? detail("Notes", o.notes) : null}
      </dl>
      {phone ? <MpesaPayPanel orderCode={o.id} phone={phone} /> : null}
      <div className="mt-5 flex flex-wrap items-center gap-3">
        <a href={help} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-[40px] items-center rounded-full bg-[#25D366] px-4 text-[14px] font-semibold text-white no-underline hover:opacity-90">
          Need help? Message on WhatsApp
        </a>
        {onRemove && (
          <button type="button" onClick={() => onRemove(o.id)} className="min-h-[40px] text-[14px] text-brown-soft underline underline-offset-4 hover:text-brown">
            Remove from this device
          </button>
        )}
      </div>
    </article>
  );
}

export default function MyOrders() {
  const [orders, setOrders] = useState<BuyerOrder[]>([]);
  const [phones, setPhones] = useState<Record<string, string>>({});
  const [missing, setMissing] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updatedAt, setUpdatedAt] = useState("");
  const [savedCount, setSavedCount] = useState(0);

  // manual lookup
  const [lid, setLid] = useState("");
  const [lphone, setLphone] = useState("");
  const [lstate, setLstate] = useState<"idle" | "loading" | "found" | "notfound" | "error">("idle");
  const [found, setFound] = useState<BuyerOrder | null>(null);
  const [savedFound, setSavedFound] = useState(false);

  const refresh = useCallback(async () => {
    const refs = readMyOrders();
    // orders placed on this device before this tracker existed are kept for /admin; include them too
    const legacy = site.features.adminDashboard ? readLocalOrders().filter((o) => !o.demo && o.id && o.phone).map((o) => ({ id: o.id, phone: o.phone })) : [];
    const all = [...refs, ...legacy.filter((l) => !refs.some((r) => r.id === l.id))].slice(0, 60);
    setSavedCount(all.length);
    if (!all.length) { setOrders([]); setMissing([]); setLoading(false); return; }
    setLoading(true);
    setError("");
    try {
      const list = await lookup(all.map((r) => ({ id: r.id, phone: r.phone })));
      const byId = new Map(list.map((o) => [o.id.toLowerCase(), o]));
      const ordered = all.map((r) => byId.get(r.id.toLowerCase())).filter((o): o is BuyerOrder => !!o);
      setOrders(ordered);
      const nextPhones: Record<string, string> = {};
      for (const r of all) nextPhones[r.id.toLowerCase()] = r.phone;
      setPhones(nextPhones);
      setMissing(all.filter((r) => !byId.has(r.id.toLowerCase())).map((r) => r.id));
      setUpdatedAt(new Date().toLocaleTimeString("en-KE", { hour: "numeric", minute: "2-digit", timeZone: "Africa/Nairobi" }));
    } catch {
      setError("We couldn't check your orders just now. Please try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const t = setTimeout(() => { void refresh(); }, 0);
    const onFocus = () => { void refresh(); };
    window.addEventListener("focus", onFocus);
    window.addEventListener("meadowlay-my-orders", onFocus);
    return () => { clearTimeout(t); window.removeEventListener("focus", onFocus); window.removeEventListener("meadowlay-my-orders", onFocus); };
  }, [refresh]);

  const remove = (id: string) => { removeMyOrder(id); void refresh(); };

  async function onLookup(e: FormEvent) {
    e.preventDefault();
    const id = lid.trim(), phone = lphone.trim();
    setFound(null); setSavedFound(false);
    if (!id || phone.replace(/\D/g, "").length < 7) { setLstate("error"); return; }
    setLstate("loading");
    try {
      const r = await fetch("/api/orders/lookup", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, phone }), cache: "no-store" });
      const j = (await r.json().catch(() => ({}))) as { ok?: boolean; orders?: BuyerOrder[] };
      if (!r.ok || !j.ok) { setLstate("error"); return; }
      if (!j.orders?.length) { setLstate("notfound"); return; }
      setFound(j.orders[0]);
      setLstate("found");
    } catch { setLstate("error"); }
  }

  const pending = orders.filter((o) => isPending(o.status));
  const past = orders.filter((o) => !isPending(o.status));
  const field = "w-full rounded-xl border-[1.5px] border-line bg-white/60 px-4 py-3 text-[16px] text-brown outline-none transition-colors placeholder:text-brown/45 focus:border-brown";

  return (
    <div className="mt-10 grid gap-10 min-[1001px]:grid-cols-12">
      <section className="min-w-0 min-[1001px]:col-span-7" aria-labelledby="device-orders" data-device-orders>
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <h2 id="device-orders" className="font-display text-[28px]">Pending &amp; recent orders</h2>
          <Button variant="outline" size="sm" onClick={() => void refresh()} disabled={loading} data-refresh-status>{loading ? "Checking…" : "Refresh status"}</Button>
        </div>
        {updatedAt && !loading && <p className="mb-4 text-[13.5px] text-brown-soft">Updated at {updatedAt} EAT</p>}
        {error && <p role="alert" className="mb-4 rounded-xl bg-[#b3261e]/10 px-4 py-3 text-[14.5px] text-[#b3261e]">{error}</p>}

        {loading && !orders.length ? (
          <p className="rounded-2xl border border-line bg-white/40 p-6 text-brown-soft" aria-live="polite">Checking your orders…</p>
        ) : !savedCount ? (
          <div className="rounded-2xl border border-line bg-white/40 p-6" data-no-orders>
            <p className="font-display text-[22px]">No orders on this device yet.</p>
            <p className="mt-2 text-brown-soft">Orders you place on this device show up here automatically. Ordered on another phone or computer? Look it up with your Order ID and phone number.</p>
            <Link href="/#order" className={buttonClass("accent", "md", "mt-5")}>Order eggs</Link>
          </div>
        ) : (
          <div className="grid gap-8">
            <div>
              <h3 className="label mb-3 text-brown-soft">Pending orders ({pending.length})</h3>
              {pending.length ? (
                <div className="grid gap-4" data-pending-list>{pending.map((o) => <OrderCard key={o.id} o={o} phone={phones[o.id.toLowerCase()]} onRemove={remove} />)}</div>
              ) : (
                <p className="rounded-2xl border border-line bg-white/40 p-5 text-brown-soft">No pending orders right now.</p>
              )}
            </div>
            {past.length > 0 && (
              <div>
                <h3 className="label mb-3 text-brown-soft">Past orders ({past.length})</h3>
                <div className="grid gap-4" data-past-list>{past.map((o) => <OrderCard key={o.id} o={o} phone={phones[o.id.toLowerCase()]} onRemove={remove} />)}</div>
              </div>
            )}
            {missing.length > 0 && !loading && (
              <p className="text-[13.5px] text-brown-soft" data-missing>{missing.length} saved {missing.length === 1 ? "order" : "orders"} couldn&rsquo;t be found ({missing.join(", ")}). If you ordered a while ago in demo mode, it may no longer be stored.</p>
            )}
          </div>
        )}
      </section>

      <section className="min-w-0 min-[1001px]:col-span-5 min-[1001px]:col-start-8" aria-labelledby="lookup-title">
        <div className="rounded-2xl bg-accent/15 p-[clamp(20px,2.5vw,30px)] min-[1001px]:sticky min-[1001px]:top-24" data-lookup>
          <h2 id="lookup-title" className="font-display text-[28px]">Look up an order</h2>
          <p className="mt-2 text-[15px] text-brown-soft">Ordered from another device? Enter your Order ID and the phone number you ordered with.</p>
          <form onSubmit={onLookup} noValidate className="mt-5 grid gap-4">
            <div>
              <label htmlFor="l-id" className="label mb-2 block">Order ID</label>
              <input id="l-id" className={field + " font-mono"} placeholder="ORD-…" autoComplete="off" value={lid} onChange={(e) => { setLid(e.target.value); setLstate("idle"); }} />
            </div>
            <div>
              <label htmlFor="l-phone" className="label mb-2 block">Phone number</label>
              <input id="l-phone" className={field} type="tel" inputMode="tel" placeholder="07XX XXX XXX" autoComplete="tel" value={lphone} onChange={(e) => { setLphone(e.target.value); setLstate("idle"); }} />
            </div>
            <Button type="submit" variant="dark" disabled={lstate === "loading"} data-lookup-submit>{lstate === "loading" ? "Looking up…" : "Find my order"}</Button>
          </form>
          <div aria-live="polite" className="mt-4">
            {lstate === "notfound" && (
              <p className="rounded-xl bg-white/60 px-4 py-3 text-[14.5px]" data-lookup-notfound>
                We couldn&rsquo;t find an order with that Order ID and phone number. Please check both and try again, or message us on WhatsApp {site.contact.phone}.
              </p>
            )}
            {lstate === "error" && <p className="rounded-xl bg-[#b3261e]/10 px-4 py-3 text-[14.5px] text-[#b3261e]" data-lookup-error>Please enter your Order ID and the phone number you ordered with, then try again.</p>}
          </div>
          {lstate === "found" && found && (
            <div className="mt-5 grid gap-3" data-lookup-result>
              <OrderCard o={found} phone={lphone.trim()} />
              {orders.some((o) => o.id === found.id) || savedFound ? (
                <p className="text-[14px] text-brown-soft">This order is saved on this device.</p>
              ) : (
                <Button variant="outline" size="sm" onClick={() => { saveMyOrder(found.id, lphone.trim()); setSavedFound(true); void refresh(); }} data-save-found>Save to this device</Button>
              )}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
