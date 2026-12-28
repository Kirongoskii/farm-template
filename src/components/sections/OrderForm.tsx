"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { site, formatPrice, waLink, productById, productOptions, productOptionLabel, optionLabel } from "@/config/site";
import { Button, buttonClass } from "@/components/ui/Button";
import { validateEnquiry, type Enquiry, type EnquiryErrors } from "@/lib/enquiry";
import { onSelectProduct, lastSelection } from "@/lib/order-bus";
import { saveLocalOrder, saveMyOrder } from "@/lib/orders-client";
import type { Order } from "@/lib/orders";
import { buildOrderCopyMessage } from "@/lib/whatsapp-order";
import { useLiveStock } from "@/components/stock/LiveStockProvider";
import MpesaPayPanel from "@/components/orders/MpesaPayPanel";

function makeEmpty(defaultCategory: "eggs" | "water" = "eggs"): Enquiry {
  const first =
    site.products.items.find((p) => p.category === defaultCategory) ?? site.products.items[0];
  return {
    name: "",
    phone: "",
    email: "",
    productId: first?.id ?? "",
    option: productOptions(first)[0]?.id ?? "",
    quantity: 1,
    area: "",
    address: "",
    deliveryDay: "",
    message: "",
    contactVia: "whatsapp",
    company: "",
  };
}

/** Order form with client-side validation. On submit it saves the order on the site and shows a confirmation card.
 *  Supports both the warm farm theme and the cool glacial Kabudho Springs water theme. */
export default function OrderForm({
  variant = "farm",
  defaultCategory = "eggs",
}: {
  variant?: "farm" | "water";
  defaultCategory?: "eggs" | "water";
} = {}) {
  const isWater = variant === "water";
  const field = isWater
    ? "w-full rounded-none border border-[#DCE6F0] bg-white px-3.5 py-3 text-[15.5px] text-[#0F172A] outline-none transition-colors placeholder:text-[#64748B]/70 focus:border-[#1B6BB5] aria-[invalid=true]:border-[#b3261e]"
    : "w-full rounded-xl border-[1.5px] border-line bg-white/60 px-4 py-3 text-[16px] text-brown outline-none transition-colors placeholder:text-brown/45 focus:border-brown aria-[invalid=true]:border-[#b3261e]";
  const [v, setV] = useState<Enquiry>(() => makeEmpty(defaultCategory));
  const [errors, setErrors] = useState<EnquiryErrors>({});
  const [step, setStep] = useState<1 | 2>(1);
  const [status, setStatus] = useState<"idle" | "sending" | "done">("idle");
  const [placed, setPlaced] = useState<{ order: Order; form: Enquiry } | null>(null);
  const [submitError, setSubmitError] = useState("");
  const [copied, setCopied] = useState(false);
  const [reorderNotice, setReorderNotice] = useState("");
  const cardRef = useRef<HTMLDivElement>(null);
  const live = useLiveStock();
  const requestIdRef = useRef<string>("");

  useEffect(() => {
    const apply = (sel: { productId: string; option?: string; quantity?: number; message?: string }) =>
      setV((o) => {
        const nextProd = productById(sel.productId);
        const opts = productOptions(nextProd);
        const validOpt =
          sel.option && opts.some((x) => x.id === sel.option)
            ? sel.option
            : opts.some((x) => x.id === o.option)
              ? o.option
              : (opts[0]?.id ?? "");
        const nextQty =
          typeof sel.quantity === "number" && Number.isInteger(sel.quantity) && sel.quantity >= 1 && sel.quantity <= 50
            ? sel.quantity
            : o.quantity;
        const nextMsg = typeof sel.message === "string" ? sel.message : o.message;
        return { ...o, productId: sel.productId, option: validOpt, quantity: nextQty, message: nextMsg };
      });
    const l = lastSelection();
    if (l) apply(l);
    if (typeof window !== "undefined") {
      const sp = new URLSearchParams(window.location.search);
      if (sp.get("reorder") === "1") {
        const itemParam = sp.get("item") ?? "";
        const qtyParam = Number(sp.get("qty") ?? "1");
        const nameParam = sp.get("name") ?? "";
        const phoneParam = sp.get("phone") ?? "";
        const zoneParam = sp.get("zone") ?? "";
        const addrParam = sp.get("address") ?? "";
        const matchedProd =
          site.products.items.find((p) => p.id === itemParam) ??
          site.products.items.find((p) => p.id.replace(/-/g, "") === itemParam.replace(/-/g, ""));
        setV((o) => {
          const prod = matchedProd ?? productById(o.productId);
          const opts = productOptions(prod);
          return {
            ...o,
            productId: prod?.id ?? o.productId,
            option: opts[0]?.id ?? o.option,
            quantity: Number.isInteger(qtyParam) && qtyParam >= 1 && qtyParam <= 50 ? qtyParam : o.quantity,
            name: nameParam || o.name,
            phone: phoneParam || o.phone,
            area: zoneParam || o.area,
            address: addrParam || o.address,
          };
        });
        setReorderNotice(
          nameParam
            ? `Welcome back, ${nameParam.split(" ")[0]}! Your usual order is pre-filled below — just tap confirm.`
            : "Your usual order is pre-filled below — just tap confirm."
        );
      }
    }
    return onSelectProduct(apply);
  }, []);

  useEffect(() => {
    if (status === "done") cardRef.current?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, [status]);

  const set = <K extends keyof Enquiry>(k: K, val: Enquiry[K]) => {
    setV((o) => ({ ...o, [k]: val }));
    if (errors[k]) setErrors((e) => ({ ...e, [k]: undefined }));
  };

  const step1Keys = new Set<keyof Enquiry>(["productId", "option", "quantity", "area", "address", "deliveryDay"]);

  function validateStep1(): boolean {
    const allErrs = validateEnquiry(v);
    const s1Errs: EnquiryErrors = {};
    for (const k of Object.keys(allErrs) as (keyof Enquiry)[]) {
      if (step1Keys.has(k)) s1Errs[k] = allErrs[k];
    }
    const first = Object.keys(s1Errs)[0];
    if (first) {
      setErrors((prev) => ({ ...prev, ...s1Errs }));
      document.getElementById("f-" + first)?.focus();
      return false;
    }
    return true;
  }

  function advanceToStep2() {
    if (validateStep1()) setStep(2);
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (step === 1) {
      advanceToStep2();
      return;
    }
    if (status === "sending") return;
    const errs = validateEnquiry(v);
    setErrors(errs);
    const first = Object.keys(errs)[0] as keyof Enquiry | undefined;
    if (first) {
      if (step1Keys.has(first)) {
        setStep(1);
        setTimeout(() => document.getElementById("f-" + first)?.focus(), 0);
      } else {
        document.getElementById("f-" + first)?.focus();
      }
      return;
    }
    if (v.company) return; // honeypot filled in by a bot
    setSubmitError("");
    setStatus("sending");
    try {
      if (!requestIdRef.current) requestIdRef.current = crypto.randomUUID();
      const r = await fetch("/api/enquiry", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...v, requestId: requestIdRef.current, zoneId: v.area }),
      });
      const j = (await r.json().catch(() => ({}))) as { ok?: boolean; order?: Order; error?: string; errors?: EnquiryErrors };
      if (r.status === 422 && j.errors) {
        setErrors(j.errors);
        const firstServer = Object.keys(j.errors)[0] as keyof Enquiry | undefined;
        if (firstServer && step1Keys.has(firstServer)) {
          setStep(1);
          setTimeout(() => document.getElementById("f-" + firstServer)?.focus(), 0);
        }
        setStatus("idle");
        return;
      }
      if (!r.ok || !j.ok || !j.order) throw new Error(j.error || "We couldn't save your order just now.");
      const order = j.order;
      setPlaced({ order, form: { ...v } });
      saveMyOrder(order.id, order.phone);
      if (site.features.adminDashboard) saveLocalOrder(order);
      setCopied(false);
      requestIdRef.current = "";
      setStatus("done");
    } catch (err) {
      setSubmitError((err instanceof Error && err.message ? err.message : "We couldn't save your order just now.") + " Please try again, or order on WhatsApp instead.");
      setStatus("idle");
    }
  }

  const product = productById(v.productId);
  const unitPrice = product ? live.priceFor(product.id, product.price) : 0;
  const selectedZone = live.zones.find((z) => z.id === v.area);
  const deliveryFee = selectedZone?.delivery_fee_kes ?? 0;
  const subtotal = unitPrice * (Number(v.quantity) || 0);
  const total = subtotal + deliveryFee;
  const soldOut = product ? !live.availableFor(product.id) : false;
  const err = (k: keyof Enquiry) =>
    errors[k] ? <p id={"e-" + k} className="mt-1.5 text-[13.5px] text-[#b3261e]">{errors[k]}</p> : null;
  const aria = (k: keyof Enquiry) => ({ id: "f-" + k, "aria-invalid": !!errors[k], "aria-describedby": errors[k] ? "e-" + k : undefined });

  if (status === "done" && placed) {
    const o = placed.order;
    const optText = optionLabel(o.productId, o.option);
    const optHeading = productOptionLabel(productById(o.productId));
    const waCopy = waLink(buildOrderCopyMessage(placed.form, o.id));
    const row = (label: string, value: string) => (
      <div className="flex items-baseline justify-between gap-4 border-b border-line py-2.5 last:border-0">
        <dt className="label text-brown-soft">{label}</dt>
        <dd className="text-right text-[15.5px]">{value}</dd>
      </div>
    );
    const copy = async () => {
      try { await navigator.clipboard.writeText(o.id); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch {}
    };
    return (
      <div ref={cardRef} className={"rounded-2xl p-[clamp(20px,3vw,36px)] " + (isWater ? "border border-[#DCE6F0] bg-white text-[#0F172A] !rounded-none" : "bg-white/55 shadow-[inset_0_1px_0_rgba(255,255,255,.8)]")} role="status" data-order-confirmation>
        <div className="inline-flex items-center gap-2 rounded-full bg-emerald-700/12 px-3.5 py-1.5 text-[13px] font-semibold text-emerald-900">
          <svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" d="M4.5 10.5l3.5 3.5 7.5-8" /></svg>
          Order received
        </div>
        <h3 className="mt-3 font-display text-[clamp(26px,3vw,36px)] leading-tight">You&rsquo;re all set{o.name ? ", " + o.name.split(" ")[0] : ""}. Your order is in.</h3>
        <p className="mt-2.5 text-brown-soft">Your order is saved with {site.name}. We&rsquo;ll confirm your order and delivery fee before delivery day.</p>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border-[1.5px] border-accent bg-accent/15 px-4 py-3">
          <div>
            <p className="label text-brown-soft">Order ID</p>
            <p className="font-mono text-[clamp(20px,2.4vw,26px)] font-medium tracking-[.02em]" data-order-id>{o.id}</p>
          </div>
          <button type="button" onClick={copy} className={buttonClass("outline", "sm")} data-copy-id aria-live="polite">{copied ? "Copied!" : "Copy ID"}</button>
        </div>

        <dl className="mt-5" data-order-summary>
          {row("Product", o.productName + " × " + o.quantity)}
          {optText ? row(optHeading, optText) : null}
          {row("Total", formatPrice(o.total))}
          {row("Delivery area", o.area)}
          {o.deliveryDay ? row("Preferred delivery day", o.deliveryDay) : null}
          {row("Payment", "Sandbox M-Pesa test or pay on delivery")}
        </dl>
        <MpesaPayPanel orderCode={o.id} phone={o.phone} water={isWater} />

        <div className="mt-5 rounded-xl border border-line bg-cream/60 p-4 text-[14px]">
          <p className="font-semibold text-brown">What happens next</p>
          <ul className="mt-2 space-y-1.5 text-brown-soft">
            <li>1. We&rsquo;ll confirm your order and delivery fee before delivery day.</li>
            <li>2. Follow your order status any time under <Link href="/orders" className="font-medium text-brown underline">My Orders</Link> with your Order ID.</li>
            <li>3. Pay via M-Pesa or pay on delivery when your order arrives.</li>
          </ul>
        </div>
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <Link href="/orders" className={buttonClass("dark", "lg")} data-track-orders>Track my orders</Link>
          <a href={waCopy} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-[56px] items-center justify-center gap-2 rounded-full bg-[#25D366] px-6 text-[16px] font-semibold text-white no-underline transition-[opacity,transform] active:scale-[0.98] hover:opacity-90" data-wa-copy>
            Send copy on WhatsApp
          </a>
          <Button variant="outline" size="lg" onClick={() => { setStatus("idle"); setPlaced(null); setStep(1); setV(makeEmpty(defaultCategory)); }} data-order-again>Place another order</Button>
        </div>
        <p className="mt-4 text-[13.5px] text-brown-soft">Sending a copy on WhatsApp is optional. You can follow your order any time under <Link href="/orders" className="underline">My Orders</Link>.</p>
      </div>
    );
  }

  return (
    <form
      onSubmit={submit}
      onKeyDown={(e) => {
        if (e.key === "Enter" && step === 1 && (e.target as HTMLElement).tagName !== "TEXTAREA" && (e.target as HTMLElement).tagName !== "BUTTON") {
          e.preventDefault();
          advanceToStep2();
        }
      }}
      noValidate
      className={"grid gap-5 rounded-2xl p-[clamp(20px,3vw,36px)] " + (isWater ? "border border-[#DCE6F0] bg-white text-[#0F172A] !rounded-none" : "bg-white/45 shadow-[inset_0_1px_0_rgba(255,255,255,.8)]")}
    >
      <div>
        <div className="flex items-center justify-between text-[12.5px] font-medium text-brown-soft">
          <span>Step {step} of 2 · {step === 1 ? "Choose your items & delivery" : "Your contact & address"}</span>
        </div>
        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-brown/10" role="progressbar" aria-valuenow={step} aria-valuemin={1} aria-valuemax={2} aria-valuetext={`Step ${step} of 2`}>
          <div className={"h-full transition-all duration-300 " + (isWater ? "bg-[#0C355E]" : "bg-brown")} style={{ width: step === 1 ? "35%" : "80%" }} />
        </div>
      </div>
      {reorderNotice && (
        <div className="rounded-2xl border border-emerald-700/20 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-950">
          {reorderNotice}
        </div>
      )}
      <div className={step === 2 ? "grid gap-5" : "hidden"}>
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
      </div>
      <div className={step === 1 ? "grid gap-5" : "hidden"}>
      {site.features.waterSection && (
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Product category">
          {([
            { id: "eggs", label: "Farm Eggs" },
            { id: "water", label: "Kabudho Springs Water" },
          ] as const).map((cat) => {
            const active = (product?.category ?? "eggs") === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                data-order-category={cat.id}
                onClick={() => {
                  const first = site.products.items.find((p) => p.category === cat.id);
                  if (!first) return;
                  const firstOpt = productOptions(first)[0]?.id ?? "";
                  setV((o) => ({ ...o, productId: first.id, option: firstOpt }));
                }}
                className={
                  "rounded-full border px-4 py-2 text-[14px] font-medium transition-colors " +
                  (active
                    ? isWater
                      ? "border-[#0C355E] bg-[#0C355E] text-white !rounded-none"
                      : "border-brown bg-brown text-cream"
                    : isWater
                      ? "border-[#DCE6F0] bg-[#F4F8FC] text-[#0F172A] hover:border-[#1B6BB5] !rounded-none"
                      : "border-line bg-white/55 text-brown hover:border-brown/60")
                }
              >
                {cat.label}
              </button>
            );
          })}
        </div>
      )}
      <div className="grid gap-5 min-[561px]:grid-cols-[1.5fr_1fr_96px]">
        <div>
          <label htmlFor="f-productId" className="label mb-2 block">Product</label>
          <select
            {...aria("productId")}
            className={field}
            value={v.productId}
            onChange={(e) => {
              const nextId = e.target.value;
              const nextProd = productById(nextId);
              const nextOpts = productOptions(nextProd);
              const nextOpt = nextOpts.some((x) => x.id === v.option) ? v.option : (nextOpts[0]?.id ?? "");
              setV((o) => ({ ...o, productId: nextId, option: nextOpt }));
              if (errors.productId) setErrors((er) => ({ ...er, productId: undefined }));
            }}
          >
            {site.products.items
              .filter((p) => !site.features.waterSection || p.category === (product?.category ?? "eggs"))
              .map((p) => (
                <option key={p.id} value={p.id} disabled={!live.availableFor(p.id)}>
                  {p.name} · {live.availableFor(p.id) ? formatPrice(live.priceFor(p.id, p.price)) : "Sold out today"}
                </option>
              ))}
          </select>
          {err("productId")}
        </div>
        <div>
          <label htmlFor="f-option" className="label mb-2 block">{productOptionLabel(product)}</label>
          <select id="f-option" className={field} value={v.option} onChange={(e) => set("option", e.target.value)}>
            {productOptions(product).map((opt) => (
              <option key={opt.id} value={opt.id}>{opt.label}</option>
            ))}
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
            {live.zones.length > 0
              ? live.zones.map((z) => (
                  <option key={z.id} value={z.id}>
                    {z.name} · delivery {formatPrice(z.delivery_fee_kes)}
                  </option>
                ))
              : site.order.areas.map((a) => <option key={a} value={a}>{a}</option>)}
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
      <div className="flex flex-wrap items-center justify-between gap-4 border-t border-line pt-4">
        <div className="font-mono text-[15px]">
          <p>Estimated total <b className="font-medium">{formatPrice(total)}</b></p>
        </div>
        <Button type="button" variant="dark" size="lg" onClick={advanceToStep2} className={(isWater ? "!rounded-none !bg-[#0C355E] !text-white hover:!bg-[#1B6BB5] " : "") + "active:scale-[0.98]"} data-step-next>Continue to details →</Button>
      </div>
      </div>
      <div className={step === 2 ? "grid gap-5" : "hidden"}>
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
        <div className="font-mono text-[15px]">
          <p>Estimated total <b className="font-medium">{formatPrice(total)}</b></p>
          {selectedZone ? <p className="mt-1 text-[12px] text-brown-soft">Includes {formatPrice(deliveryFee)} delivery{selectedZone.min_order_kes ? " · minimum " + formatPrice(selectedZone.min_order_kes) : ""}</p> : null}
          {soldOut ? <p className="mt-1 text-[13px] text-[#b3261e]">This item is sold out today.</p> : null}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" onClick={() => setStep(1)} className="inline-flex min-h-[44px] items-center justify-center rounded-full border border-line px-4 text-[14px] font-medium text-brown hover:border-brown cursor-pointer">← Back</button>
          <Button type="submit" variant="dark" size="lg" disabled={status === "sending" || soldOut} className={(isWater ? "!rounded-none !bg-[#0C355E] !text-white hover:!bg-[#1B6BB5] " : "") + "active:scale-[0.98]"} data-place-order>{soldOut ? "Sold out today" : status === "sending" ? "Placing your order…" : "Place order"}</Button>
        </div>
      </div>
      </div>
      {submitError && <p role="alert" className="text-[14px] text-[#b3261e]" data-order-error>{submitError}</p>}
      <div className="flex flex-wrap items-center justify-between gap-3 text-[13.5px] text-brown-soft">
        <p>Your order is saved on the site and you get an Order ID to track it. We&rsquo;ll confirm before delivery.</p>
        <a href={waLink()} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 font-semibold text-brown underline underline-offset-4" data-wa-instead>
          Or order on WhatsApp instead
        </a>
      </div>
    </form>
  );
}
