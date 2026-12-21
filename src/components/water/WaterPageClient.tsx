"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { site, formatPrice, productOptions, telLink, waLink, type Product } from "@/config/site";
import { selectProduct } from "@/lib/order-bus";
import { scrollToId } from "@/lib/scroll";
import WaterBottle3D, { type BottleSize, type CapStyle } from "@/components/three/WaterBottle3D";
import OrderForm from "@/components/sections/OrderForm";

const ID_TO_SIZE: Record<string, BottleSize> = {
  "water-500ml": "500ml",
  "water-5l": "5l",
  "water-18l": "18l",
};

const SIZE_LABEL: Record<BottleSize, string> = {
  "500ml": "500 ml",
  "5l": "5 L",
  "18l": "18 L",
};

const PURITY_FACTS = [
  { label: "pH Balance", value: "7.4 Neutral", detail: "Naturally mineral-balanced at highland source" },
  { label: "Mineral Profile", value: "Ca · Mg · HCO₃", detail: "Clean, crisp finish with zero synthetic aftertaste" },
  { label: "Nairobi Routes", value: "Wed & Sat", detail: "Doorstep delivery across Nairobi, 9 a.m. – 6 p.m. EAT" },
  { label: "Payment", value: "On Delivery", detail: "M-Pesa or cash once you receive your sealed bottles" },
];

const MARQUEE_ITEMS = [
  "KABUDHO SPRINGS",
  "DRINK THE CALM",
  "pH 7.4 BALANCED",
  "CALCIUM 18.4 mg/L",
  "MAGNESIUM 6.2 mg/L",
  "TAMPER-SEALED AT SOURCE",
  "NAIROBI WED & SAT DELIVERY",
];

export default function WaterPageClient() {
  const w = site.water;
  const c = site.contact;
  const rootRef = useRef<HTMLDivElement>(null);

  const products = useMemo(
    () =>
      w.productIds
        .map((id) => site.products.items.find((p) => p.id === id))
        .filter((p): p is Product => Boolean(p)),
    [w.productIds]
  );

  const [activeId, setActiveId] = useState<string>(products[0]?.id ?? "water-500ml");
  const [selectedOptions, setSelectedOptions] = useState<Record<string, string>>(() => {
    const init: Record<string, string> = {};
    for (const p of products) init[p.id] = productOptions(p)[0]?.id ?? "";
    return init;
  });

  // Scroll-driven editorial reveals (always runs regardless of OS reduced-motion preference)
  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const targets = Array.from(el.querySelectorAll<HTMLElement>(".water-reveal"));
    if (!targets.length) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-in");
            io.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.12, rootMargin: "0px 0px -30px 0px" }
    );
    targets.forEach((t) => io.observe(t));
    return () => io.disconnect();
  }, []);

  const activeProduct = products.find((p) => p.id === activeId) ?? products[0];
  const activeSize: BottleSize = ID_TO_SIZE[activeProduct.id] ?? "500ml";
  const capStyle: CapStyle = selectedOptions["water-500ml"] === "sports" ? "sports" : "classic";

  const chooseOption = (productId: string, optionId: string) => {
    setSelectedOptions((prev) => ({ ...prev, [productId]: optionId }));
    setActiveId(productId);
  };

  const orderProduct = (p: Product) => {
    const option = selectedOptions[p.id] ?? productOptions(p)[0]?.id;
    selectProduct({ productId: p.id, option });
    scrollToId("water-order");
  };

  return (
    <div ref={rootRef} className="min-h-dvh bg-[#F7FBFD] text-[#071826]">
      {/* Dramatic Deep-Abyssal Hero + Backlit 3D Bottle Stage */}
      <section
        id="water-hero"
        aria-labelledby="water-hero-title"
        className="relative overflow-hidden pb-14 pt-[calc(var(--nav-h)+24px)] text-white min-[901px]:pb-20"
        style={{
          background:
            "radial-gradient(ellipse 75% 65% at 28% 42%, #0B3954 0%, #072138 44%, #041322 100%)",
        }}
      >
        {/* Subtle animated underwater caustic refraction atmosphere */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          <div
            className="water-caustic-a absolute -left-[12%] top-[6%] h-[520px] w-[520px] rounded-full blur-[95px]"
            style={{ background: "radial-gradient(circle, rgba(36,184,204,0.34) 0%, rgba(11,57,84,0) 70%)" }}
          />
          <div
            className="water-caustic-b absolute right-[4%] top-[28%] h-[440px] w-[440px] rounded-full blur-[110px]"
            style={{ background: "radial-gradient(circle, rgba(103,232,249,0.20) 0%, rgba(7,33,56,0) 72%)" }}
          />
        </div>

        <div className="wrap relative z-10">
          {/* Editorial Hero Header */}
          <div className="flex flex-col gap-3 min-[901px]:flex-row min-[901px]:items-end min-[901px]:justify-between">
            <div className="max-w-2xl">
              <p className="label inline-flex items-center gap-2 text-[#67E8F9]">
                <span className="inline-block h-1.5 w-1.5 rounded-full bg-[#24B8CC]" aria-hidden="true" />
                Kabudho Springs · Highland Spring Water
              </p>
              <h1
                id="water-hero-title"
                className="mt-2 font-display text-[clamp(36px,4.5vw,66px)] font-[380] leading-[1.01] tracking-[-.025em] text-white"
              >
                Kabudho Springs — <em className="text-[#A5F3FC]">Drink the Calm.</em>
              </h1>
            </div>
            <p className="max-w-[44ch] text-[15px] leading-relaxed text-[#D8EEF5]/78 min-[901px]:pb-1">
              {w.intro}
            </p>
          </div>

          {/* Main 2-column Interactive 3D Dark Studio Stage + Frosted Glass Cards */}
          <div className="mt-7 grid gap-6 min-[901px]:mt-8 min-[901px]:grid-cols-12 min-[901px]:items-start">
            {/* Left: Luminous Dark-Field 3D Studio Stage (sticky on desktop for 1024x540 framing) */}
            <div
              className="relative flex flex-col overflow-hidden rounded-3xl border border-white/12 shadow-[0_32px_90px_-30px_rgba(0,0,0,0.75)] min-[901px]:sticky min-[901px]:top-[calc(var(--nav-h)+14px)] min-[901px]:col-span-6"
              style={{
                background:
                  "radial-gradient(ellipse 85% 78% at 50% 46%, #0D3D5A 0%, #072239 52%, #03111E 100%)",
              }}
            >
              {/* Top Size Tabs + 500ml Cap Style Switch */}
              <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 px-4 pt-4 min-[561px]:px-5">
                <div
                  className="inline-flex rounded-full border border-white/14 bg-[#041322]/70 p-1 backdrop-blur-md"
                  role="tablist"
                  aria-label="Bottle size"
                >
                  {products.map((p) => {
                    const sz = ID_TO_SIZE[p.id] ?? "500ml";
                    const isActive = p.id === activeProduct.id;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        data-water-tab={sz}
                        onClick={() => setActiveId(p.id)}
                        className={
                          "rounded-full px-3.5 py-1.5 font-mono text-[12px] font-medium tracking-[.06em] transition-all duration-200 " +
                          (isActive
                            ? "bg-[#24B8CC] text-[#041322] shadow-[0_0_18px_rgba(36,184,204,0.45)]"
                            : "text-white/75 hover:text-white")
                        }
                      >
                        {SIZE_LABEL[sz]}
                      </button>
                    );
                  })}
                </div>

                {activeSize === "500ml" && (
                  <div
                    className="inline-flex rounded-full border border-white/14 bg-[#041322]/70 p-1 backdrop-blur-md"
                    aria-label="500 ml cap style"
                  >
                    {(["classic", "sports"] as const).map((cap) => {
                      const active = capStyle === cap;
                      return (
                        <button
                          key={cap}
                          type="button"
                          data-cap-toggle={cap}
                          onClick={() => chooseOption("water-500ml", cap)}
                          className={
                            "rounded-full px-3 py-1 text-[12px] font-medium transition-colors " +
                            (active
                              ? "bg-white text-[#041322]"
                              : "text-white/75 hover:text-white")
                          }
                        >
                          {cap === "classic" ? "Classic cap" : "Sports cap"}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* 3D Canvas Stage with Animated Backlit Aqua Halo */}
              <div className="relative h-[305px] w-full min-[561px]:h-[345px] min-[901px]:h-[min(365px,calc(100dvh-195px))] min-[901px]:min-h-[300px]">
                <div
                  aria-hidden="true"
                  className="water-caustic-a pointer-events-none absolute inset-0"
                  style={{
                    background:
                      "radial-gradient(circle at 50% 48%, rgba(103,232,249,0.28) 0%, rgba(27,168,190,0.14) 36%, transparent 68%)",
                  }}
                />
                <WaterBottle3D size={activeSize} capStyle={capStyle} />
              </div>

              {/* Bottom Studio HUD Bar (centered/right-aligned so bottom-left Ask Us button never overlaps) */}
              <div className="relative z-10 flex flex-wrap items-center justify-end gap-x-5 gap-y-1 border-t border-white/10 bg-[#03101D]/75 px-5 py-3 text-[12px] text-[#D8EEF5] backdrop-blur-md">
                <span className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[.08em] text-[#67E8F9]/90">
                  <span className="inline-block h-1.5 w-1.5 rounded-full bg-[#24B8CC]" aria-hidden="true" />
                  Drag to rotate 360°
                </span>
                <span className="font-mono text-[12px] font-medium text-white">
                  {SIZE_LABEL[activeSize]} · {formatPrice(activeProduct.price)}
                  {activeProduct.unit ? " / " + activeProduct.unit : ""}
                </span>
              </div>
            </div>

            {/* Right: 3 Dark Frosted-Glass Product Cards */}
            <div className="flex flex-col gap-3.5 min-[901px]:col-span-6">
              {products.map((item) => {
                const sz = ID_TO_SIZE[item.id] ?? "500ml";
                const isActive = item.id === activeProduct.id;
                const opts = productOptions(item);
                const currentOpt = selectedOptions[item.id] ?? opts[0]?.id ?? "";

                return (
                  <article
                    key={item.id}
                    onClick={() => setActiveId(item.id)}
                    data-water-card={sz}
                    className={
                      "group relative cursor-pointer rounded-2xl border p-5 backdrop-blur-xl transition-all duration-300 hover:-translate-y-0.5 " +
                      (isActive
                        ? "border-[#24B8CC]/75 bg-white/[0.10] shadow-[0_20px_50px_-22px_rgba(36,184,204,0.45)] ring-1 ring-[#67E8F9]/30"
                        : "border-white/12 bg-white/[0.045] hover:border-white/25 hover:bg-white/[0.075]")
                    }
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-full bg-[#24B8CC]/20 px-2.5 py-0.5 font-mono text-[11px] font-medium uppercase tracking-[.07em] text-[#A5F3FC]">
                            {SIZE_LABEL[sz]}
                          </span>
                          {item.badge && (
                            <span className="rounded-full border border-white/15 bg-white/10 px-2.5 py-0.5 font-mono text-[10.5px] font-medium uppercase tracking-[.07em] text-white/90">
                              {item.badge}
                            </span>
                          )}
                        </div>
                        <h2 className="mt-1.5 font-display text-[20px] font-normal leading-tight tracking-[-.015em] text-white min-[561px]:text-[22px]">
                          {item.name}
                        </h2>
                      </div>
                      <div className="shrink-0 text-right">
                        <p className="whitespace-nowrap font-mono text-[17px] font-semibold text-[#67E8F9]">
                          {formatPrice(item.price)}
                        </p>
                        {item.unit && (
                          <p className="label mt-0.5 text-[11px] text-white/55">{item.unit}</p>
                        )}
                      </div>
                    </div>

                    <p className="mt-2 text-[14.5px] leading-relaxed text-[#D8EEF5]/78">
                      {item.description}
                    </p>

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-3.5">
                      <div className="flex flex-wrap items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                        {opts.map((opt) => {
                          const picked = currentOpt === opt.id;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => chooseOption(item.id, opt.id)}
                              className={
                                "rounded-full border px-3 py-1 text-[12.5px] font-medium transition-colors " +
                                (picked
                                  ? "border-[#67E8F9] bg-[#67E8F9]/20 text-white"
                                  : "border-white/15 bg-white/5 text-white/75 hover:border-white/35 hover:text-white")
                              }
                            >
                              {opt.label}
                            </button>
                          );
                        })}
                      </div>

                      <button
                        type="button"
                        data-order-water={item.id}
                        onClick={(e) => {
                          e.stopPropagation();
                          orderProduct(item);
                        }}
                        className="inline-flex min-h-[38px] items-center justify-center rounded-full bg-[#24B8CC] px-5 text-[13.5px] font-semibold text-[#041322] transition-colors hover:bg-[#67E8F9]"
                      >
                        Order now
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Kinetic Mineral-Purity Ticker Divider */}
      <div className="overflow-hidden border-y border-[#071826]/10 bg-[#071826] py-3.5 text-[#A5F3FC]" aria-hidden="true">
        <div className="water-marquee gap-10 font-mono text-[12px] tracking-[.16em]">
          {[...MARQUEE_ITEMS, ...MARQUEE_ITEMS].map((item, idx) => (
            <span key={idx} className="inline-flex items-center gap-10 whitespace-nowrap">
              <span>{item}</span>
              <span className="h-1 w-1 rounded-full bg-[#24B8CC]" />
            </span>
          ))}
        </div>
      </div>

      {/* Crisp Mineral-Alabaster Editorial Purity Band */}
      <section className="bg-[#FFFFFF] py-14 text-[#071826]">
        <div className="wrap">
          <dl className="grid grid-cols-2 gap-5 min-[901px]:grid-cols-4">
            {PURITY_FACTS.map((f, idx) => (
              <div
                key={f.label}
                style={{ transitionDelay: idx * 70 + "ms" }}
                className="water-reveal rounded-2xl border border-[#071826]/8 bg-[#F7FBFD] p-5"
              >
                <dt className="label text-[11px] text-[#148DA0]">{f.label}</dt>
                <dd className="mt-1.5 font-display text-[23px] text-[#071826]">{f.value}</dd>
                <p className="mt-1 text-[13.5px] leading-relaxed text-[#071826]/65">{f.detail}</p>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* Refined Frost-Alabaster On-Page Order Section (#water-order) */}
      <section
        id="water-order"
        aria-labelledby="water-order-title"
        className="border-t border-[#071826]/8 bg-gradient-to-b from-[#F7FBFD] to-[#EBF6FA] py-[clamp(64px,8vw,116px)] text-[#071826]"
      >
        <div className="wrap">
          <div className="grid gap-x-[var(--gap)] gap-y-10 min-[1001px]:grid-cols-12">
            <div className="water-reveal min-[1001px]:col-span-4">
              <p className="label mb-3 text-[#148DA0]">Order Water</p>
              <h2
                id="water-order-title"
                className="font-display text-[clamp(34px,4.2vw,58px)] font-[380] leading-[1.02] tracking-[-.022em] text-[#071826]"
              >
                Order <em className="text-[#0F4C75]">Kabudho Springs.</em>
              </h2>
              <p className="mt-4 max-w-[44ch] text-[15.5px] leading-relaxed text-[#071826]/72">
                Pick your bottle size, quantity, and Nairobi delivery area right here. You&rsquo;ll get an instant Order ID to track delivery under My Orders — pay on delivery by M-Pesa or cash.
              </p>

              <div className="mt-7 flex flex-col gap-3 text-[15px] text-[#071826]">
                <a
                  href={waLink("Hi Kabudho Springs, I'd like to order spring water.")}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[46px] w-max items-center justify-center rounded-full border border-[#071826]/20 bg-white px-5 text-[14.5px] font-semibold text-[#071826] no-underline transition-colors hover:border-[#1BA8BE] hover:bg-[#F7FBFD]"
                >
                  Or order on WhatsApp instead
                </a>
                <Link href="/orders" className="w-max font-medium text-[#0F4C75] no-underline hover:underline">
                  Track my orders
                </Link>
                <a href={telLink()} className="w-max no-underline hover:underline">
                  Call {c.phone}
                </a>
                <Link href="/" className="w-max text-[#071826]/70 no-underline hover:text-[#071826] hover:underline">
                  ← Back to {site.name} eggs
                </Link>
                <p className="label mt-2 text-[#071826]/55">{c.hours}</p>
              </div>
            </div>

            <div className="water-reveal min-[1001px]:col-span-7 min-[1001px]:col-start-6">
              <OrderForm variant="water" defaultCategory="water" />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
