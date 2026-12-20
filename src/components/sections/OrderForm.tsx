"use client";
import { useEffect, useState, type FormEvent } from "react";
import { site, formatPrice, waLink, productById } from "@/config/site";
import { Button, buttonClass } from "@/components/ui/Button";
import { validateEnquiry, type Enquiry, type EnquiryErrors } from "@/lib/enquiry";
import { onSelectProduct, lastSelection } from "@/lib/order-bus";
import { saveLocalOrder } from "@/lib/orders-client";
import type { Order } from "@/lib/orders";
import { buildOrderMessage } from "@/lib/whatsapp-order";

const empty: Enquiry = {
  name: "", phone: "", email: "", productId: site.products.items[0]?.id ?? "", option: site.carton.shells[0]?.id ?? "",
  quantity: 1, area: "", address: "", deliveryDay: "", message: "", contactVia: "whatsapp", company: "",
};

const field = "w-full rounded-xl border-[1.5px] border-line bg-white/60 px-4 py-3 text-[16px] text-brown outline-none transition-colors placeholder:text-brown/45 focus:border-brown aria-[invalid=true]:border-[#b3261e]";

/**
 * Opens the wa.me link in a new tab, straight from the submit click so popup blockers allow it.
 * On phones/tablets that tab hands over to the WhatsApp app; on desktop it shows WhatsApp Web.
 * The order page stays open behind it, showing the success state and the "Open WhatsApp" fallback.
 */
function openWhatsApp(url: string) {
  const w = window.open(url, "_blank");
  if (w) w.opener = null;
}

/** Local copy of an order, used by /admin if the server response doesn't arrive (same shape the server stores). */
function buildLocalOrder(id: string, e: Enquiry): Order {
  const p = productById(e.productId);
  const qty = Number(e.quantity) || 1;
  return {
    id, createdAt: new Date().toISOString(), name: e.name.trim(), phone: e.phone.trim(), email: e.email.trim() || null,
    productId: e.productId, productName: p?.name ?? e.productId, option: e.option || null, quantity: qty, unitPrice: p?.price ?? 0, total: (p?.price ?? 0) * qty,
    area: e.area, address: e.address.trim() || null, deliveryDay: e.deliveryDay ?? null, notes: e.message.trim() || null, status: "new",
  };
}

/** Order form with client-side validation. On submit it opens WhatsApp with the order typed out. */
export default function OrderForm() {
  const [v, setV] = useState<Enquiry>(empty);
  const [errors, setErrors] = useState<EnquiryErrors>({});
  const [status, setStatus] = useState<"idle" | "done">("idle");
  const [waUrl, setWaUrl] = useState("");

  useEffect(() => {
    const apply = (sel: { productId: string; option?: string }) =>
      setV((o) => ({ ...o, productId: sel.productId, option: sel.option ?? o.option }));
    const l = lastSelection();
    if (l) apply(l);
    return onSelectProduct(apply);
  }, []);

  const set = <K extends keyof Enquiry>(k: K, val: Enquiry[K]) => {
    setV((o) => ({ ...o, [k]: val }));
    if (errors[k]) setErrors((e) => ({ ...e, [k]: undefined }));
  };

  function submit(e: FormEvent) {
    e.preventDefault();
    const errs = validateEnquiry(v);
    setErrors(errs);
    const first = Object.keys(errs)[0];
    if (first) { document.getElementById("f-" + first)?.focus(); return; }
    if (v.company) return; // honeypot filled in by a bot
    const url = waLink(buildOrderMessage(v));
    setWaUrl(url);
    openWhatsApp(url);
    setStatus("done");
    // optional logging / server-side validation: fire and forget, never blocks WhatsApp
    if (site.features.adminDashboard) {
      // record the order for /admin; keep a copy in this browser so /admin shows it on this device
      const orderId = "WEB-" + Date.now().toString(36).toUpperCase() + Math.random().toString(36).slice(2, 5).toUpperCase();
      saveLocalOrder(buildLocalOrder(orderId, v));
      fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...v, orderId }),
        keepalive: true,
      })
        .then(async (r) => { const j = (await r.json().catch(() => ({}))) as { order?: Order }; if (j.order) saveLocalOrder(j.order); })
        .catch(() => {});
    } else {
      fetch("/api/enquiry", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(v),
        keepalive: true,
      }).catch(() => {});
    }
  }

  const product = productById(v.productId);
  const total = product ? product.price * (Number(v.quantity) || 0) : 0;
  const err = (k: keyof Enquiry) =>
    errors[k] ? <p id={"e-" + k} className="mt-1.5 text-[13.5px] text-[#b3261e]">{errors[k]}</p> : null;
  const aria = (k: keyof Enquiry) => ({ id: "f-" + k, "aria-invalid": !!errors[k], "aria-describedby": errors[k] ? "e-" + k : undefined });

  if (status === "done") {
    return (
      <div className="rounded-2xl bg-white/50 p-8" role="status">
        <p className="font-display text-3xl">{site.order.success}</p>
        <p className="mt-4 text-brown-soft">
          Your order is ready in WhatsApp as a message to {site.name}. Just press <b>Send</b> there to place it.
          If WhatsApp didn&rsquo;t open, tap the button below.
        </p>
        <div className="mt-6 flex flex-wrap items-center gap-4">
          <a href={waUrl} target="_blank" rel="noopener noreferrer" className={buttonClass("dark", "lg")} data-wa-open>
            Open WhatsApp
          </a>
          <Button variant="outline" onClick={() => { setStatus("idle"); setV(empty); }}>Send another order</Button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={submit} noValidate className="grid gap-5 rounded-2xl bg-white/45 p-[clamp(20px,3vw,36px)] shadow-[inset_0_1px_0_rgba(255,255,255,.8)]">
      <div className="grid gap-5 min-[561px]:grid-cols-2">
        <div>
          <label htmlFor="f-name" className="label mb-2 block">Your name</label>
          <input {...aria("name")} className={field} autoComplete="name" value={v.name} onChange={(e) => set("name", e.target.value)} />
          {err("name")}
        </div>
        <div>
          <label htmlFor="f-phone" className="label mb-2 block">Phone / WhatsApp</label>
          <input {...aria("phone")} className={field} type="tel" inputMode="tel" autoComplete="tel" placeholder="07XX XXX XXX" value={v.phone} onChange={(e) => set("phone", e.target.value)} />
          {err("phone")}
        </div>
      </div>
      <div>
        <label htmlFor="f-email" className="label mb-2 block">Email <span className="normal-case tracking-normal text-brown-soft">(optional)</span></label>
        <input {...aria("email")} className={field} type="email" autoComplete="email" value={v.email} onChange={(e) => set("email", e.target.value)} />
        {err("email")}
      </div>
      <div className="grid gap-5 min-[561px]:grid-cols-[1.5fr_1fr_96px]">
        <div>
          <label htmlFor="f-productId" className="label mb-2 block">Product</label>
          <select {...aria("productId")} className={field} value={v.productId} onChange={(e) => set("productId", e.target.value)}>
            {site.products.items.map((p) => <option key={p.id} value={p.id}>{p.name} · {formatPrice(p.price)}</option>)}
          </select>
          {err("productId")}
        </div>
        <div>
          <label htmlFor="f-option" className="label mb-2 block">Shell</label>
          <select id="f-option" className={field} value={v.option} onChange={(e) => set("option", e.target.value)}>
            {site.carton.shells.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="f-quantity" className="label mb-2 block">Qty</label>
          <input {...aria("quantity")} className={field} type="number" min={1} max={50} inputMode="numeric" value={v.quantity} onChange={(e) => set("quantity", e.target.value === "" ? 0 : Number(e.target.value))} />
          {err("quantity")}
        </div>
      </div>
      <div className="grid gap-5 min-[561px]:grid-cols-2">
        <div>
          <label htmlFor="f-area" className="label mb-2 block">Area</label>
          <select {...aria("area")} className={field} value={v.area} onChange={(e) => set("area", e.target.value)}>
            <option value="">Choose your area</option>
            {site.order.areas.map((a) => <option key={a} value={a}>{a}</option>)}
          </select>
          {err("area")}
        </div>
        <div>
          <label htmlFor="f-address" className="label mb-2 block">Delivery address <span className="normal-case tracking-normal text-brown-soft">(optional)</span></label>
          <input {...aria("address")} className={field} autoComplete="street-address" value={v.address} onChange={(e) => set("address", e.target.value)} />
          {err("address")}
        </div>
      </div>
      <div>
        <label htmlFor="f-deliveryDay" className="label mb-2 block">Preferred delivery day</label>
        <select {...aria("deliveryDay")} className={field} value={v.deliveryDay ?? ""} onChange={(e) => set("deliveryDay", e.target.value)}>
          <option value="">Choose a day</option>
          {site.order.deliveryDays.map((d) => <option key={d} value={d}>{d}</option>)}
        </select>
        {err("deliveryDay")}
      </div>
      <div>
        <label htmlFor="f-message" className="label mb-2 block">Anything else? <span className="normal-case tracking-normal text-brown-soft">(optional)</span></label>
        <textarea {...aria("message")} className={field + " min-h-[96px] resize-y"} value={v.message} onChange={(e) => set("message", e.target.value)} />
        {err("message")}
      </div>
      <fieldset>
        <legend className="label mb-2">Best way to reach you</legend>
        <div className="flex flex-wrap gap-2.5">
          {(["whatsapp", "phone", "email"] as const).map((c) => (
            <label key={c} className="chip relative block cursor-pointer">
              <input type="radio" name="contactVia" value={c} checked={v.contactVia === c} onChange={() => set("contactVia", c)} />
              <span className="!min-h-[44px] capitalize">{c === "whatsapp" ? "WhatsApp" : c}</span>
            </label>
          ))}
        </div>
      </fieldset>
      {/* honeypot */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label htmlFor="f-company">Company</label>
        <input id="f-company" tabIndex={-1} autoComplete="off" value={v.company} onChange={(e) => set("company", e.target.value)} />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-4 border-t border-line pt-5">
        <p className="font-mono text-[15px]">Estimated total <b className="font-medium">{formatPrice(total)}</b></p>
        <Button type="submit" variant="dark" size="lg">Order on WhatsApp</Button>
      </div>
      <p className="text-[13.5px] text-brown-soft">
        This opens WhatsApp with your order typed out. Press Send there and we&rsquo;ll confirm before delivery.
      </p>
    </form>
  );
}
