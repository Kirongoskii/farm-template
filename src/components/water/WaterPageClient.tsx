"use client";
import { useMemo, useState } from "react";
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
  { label: "pH Balance", value: "7.4 Neutral", detail: "Naturally mineral-balanced at source" },
  { label: "Filtration", value: "Highland Spring", detail: "Tamper-sealed clear PET & carboys" },
  { label: "Nairobi Rounds", value: "Wed & Sat", detail: "9 a.m. – 6 p.m. EAT doorstep delivery" },
  { label: "Payment", value: "On Delivery", detail: "M-Pesa or cash once your order arrives" },
];

export default function WaterPageClient() {
  const w = site.water;
  const c = site.contact;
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
    <div className="min-h-dvh bg-[#F4FAFC] text-[#0B2545]">
      {/* Hero + Interactive 3D Studio Showcase */}
      <section
        aria-labelledby="water-hero-title"
        className="relative overflow-hidden pb-14 pt-[calc(var(--nav-h)+26px)] min-[901px]:pb-20"
        style={{
          background:
            "radial-gradient(ellipse 80% 55% at 22% 18%, rgba(41, 184, 202, 0.16) 0%, rgba(230, 244, 248, 0.65) 48%, #F4FAFC 100%)",
        }}
      >
        <div className="wrap relative">
          {/* Compact Editorial Hero Header */}
          <div className="flex flex-col gap-3 min-[901px]:flex-row min-[901px]:items-end min-[901px]:justify-between">
            <div className="max-w-2xl">
              <p className="label text-[#148DA0]">Kabudho Springs · Natural Highland Spring Water</p>
              <h1
                id="water-hero-title"
                className="mt-2 font-display text-[clamp(36px,4.5vw,66px)] font-[380] leading-[1.01] tracking-[-.025em] text-[#0B2545]"
              >
                Kabudho Springs — <em className="text-[#103A6E]">Drink the Calm.</em>
              </h1>
            </div>
            <p className="max-w-[44ch] text-[15px] leading-relaxed text-[#0B2545]/72 min-[901px]:pb-1">
              {w.intro}
            </p>
          </div>

          {/* Main 2-column Interactive 3D Stage + Frosted Product Cards */}
          <div className="mt-7 grid gap-6 min-[901px]:mt-8 min-[901px]:grid-cols-12 min-[901px]:items-start">
            {/* Left: Luminous Studio 3D Stage (sticky on desktop so full bottle fits cleanly at 1024x540) */}
            <div
              className="relative flex flex-col overflow-hidden rounded-3xl border border-[#1CA9BC]/25 shadow-[0_28px_70px_-34px_rgba(11,37,69,0.34)] min-[901px]:sticky min-[901px]:top-[calc(var(--nav-h)+14px)] min-[901px]:col-span-6"
              style={{
                background:
                  "linear-gradient(180deg, #CFE8F4 0%, #E7F5FA 42%, #D7EEF7 80%, #C5E2F0 100%)",
              }}
            >
              {/* Top Size Tabs + 500ml Cap Style Switch */}
              <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 px-4 pt-4 min-[561px]:px-5">
                <div
                  className="inline-flex rounded-full border border-[#0B2545]/10 bg-white/85 p-1 shadow-xs backdrop-blur-md"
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
                          "rounded-full px-3.5 py-1.5 font-mono text-[12px] font-medium tracking-[.06em] transition-colors " +
                          (isActive
                            ? "bg-[#0B2545] text-white shadow-xs"
                            : "text-[#0B2545]/75 hover:text-[#0B2545]")
                        }
                      >
                        {SIZE_LABEL[sz]}
                      </button>
                    );
                  })}
                </div>

                {activeSize === "500ml" && (
                  <div
                    className="inline-flex rounded-full border border-[#0B2545]/10 bg-white/85 p-1 shadow-xs backdrop-blur-md"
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
                              ? "bg-[#1CA9BC] text-white"
                              : "text-[#0B2545]/75 hover:text-[#0B2545]")
                          }
                        >
                          {cap === "classic" ? "Classic cap" : "Sports cap"}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* 3D Canvas Stage */}
              <div className="relative h-[300px] w-full min-[561px]:h-[340px] min-[901px]:h-[min(365px,calc(100dvh-195px))] min-[901px]:min-h-[300px]">
                {/* Crisp studio pedestal radial spotlight */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0"
                  style={{
                    background:
                      "radial-gradient(circle at 50% 44%, rgba(255,255,255,0.92) 0%, rgba(214,238,248,0.38) 46%, rgba(16,58,110,0.08) 100%)",
                  }}
                />
                <WaterBottle3D size={activeSize} capStyle={capStyle} />
              </div>

              {/* Bottom Studio HUD Bar */}
              <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 border-t border-[#0B2545]/10 bg-white/75 px-5 py-3 text-[12.5px] text-[#0B2545] backdrop-blur-md">
                <span className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[.08em] text-[#0B2545]/70">
                  <span className="inline-block h-2 w-2 rounded-full bg-[#1CA9BC]" aria-hidden="true" />
                  Drag to rotate 360°
                </span>
                <span className="font-mono text-[12px] font-medium text-[#0B2545]">
                  {SIZE_LABEL[activeSize]} · {formatPrice(activeProduct.price)}
                  {activeProduct.unit ? " / " + activeProduct.unit : ""}
                </span>
              </div>
            </div>

            {/* Right: 3 Frosted-Glass Kabudho Springs Product Cards */}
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
                      "group relative cursor-pointer rounded-2xl border p-5 backdrop-blur-md transition-all duration-200 " +
                      (isActive
                        ? "border-[#1CA9BC] bg-white/95 shadow-[0_18px_40px_-24px_rgba(11,37,69,0.35)] ring-1 ring-[#1CA9BC]/35"
                        : "border-[#0B2545]/10 bg-white/70 hover:border-[#1CA9BC]/60 hover:bg-white/90")
                    }
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-full bg-[#E6F4F8] px-2.5 py-0.5 font-mono text-[11px] font-medium uppercase tracking-[.07em] text-[#103A6E]">
                            {SIZE_LABEL[sz]}
                          </span>
                          {item.badge && (
                            <span className="rounded-full bg-[#1CA9BC]/16 px-2.5 py-0.5 font-mono text-[10.5px] font-medium uppercase tracking-[.07em] text-[#0E7485]">
                              {item.badge}
                            </span>
                          )}
                        </div>
                        <h2 className="mt-1.5 font-display text-[20px] font-normal leading-tight tracking-[-.015em] text-[#0B2545] min-[561px]:text-[22px]">
                          {item.name}
                        </h2>
                      </div>
                      <div className="shrink-0 text-right">
                        <p className="whitespace-nowrap font-mono text-[17px] font-semibold text-[#103A6E]">
                          {formatPrice(item.price)}
                        </p>
                        {item.unit && (
                          <p className="label mt-0.5 text-[11px] text-[#0B2545]/55">{item.unit}</p>
                        )}
                      </div>
                    </div>

                    <p className="mt-2 text-[14.5px] leading-relaxed text-[#0B2545]/72">
                      {item.description}
                    </p>

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#0B2545]/10 pt-3.5">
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
                                  ? "border-[#0B2545] bg-[#0B2545] text-white"
                                  : "border-[#0B2545]/15 bg-[#F4FAFC] text-[#0B2545] hover:border-[#1CA9BC]")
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
                        className="inline-flex min-h-[38px] items-center justify-center rounded-full bg-[#0B2545] px-5 text-[13.5px] font-semibold text-white transition-colors hover:bg-[#103A6E]"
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

      {/* Spring Purity & Delivery Band */}
      <section className="border-y border-[#0B2545]/10 bg-[#E6F4F8]/70 py-10">
        <div className="wrap">
          <dl className="grid grid-cols-2 gap-6 min-[901px]:grid-cols-4">
            {PURITY_FACTS.map((f) => (
              <div key={f.label} className="rounded-2xl border border-white/80 bg-white/65 p-5 backdrop-blur-sm">
                <dt className="label text-[11px] text-[#148DA0]">{f.label}</dt>
                <dd className="mt-1.5 font-display text-[22px] text-[#0B2545]">{f.value}</dd>
                <p className="mt-1 text-[13.5px] text-[#0B2545]/68">{f.detail}</p>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* On-page Cool Spring-Water Order Section (#water-order) */}
      <section
        id="water-order"
        aria-labelledby="water-order-title"
        className="py-[clamp(64px,8vw,116px)]"
        style={{
          background:
            "linear-gradient(180deg, #E6F4F8 0%, #D6EEF4 55%, #CBE7F0 100%)",
        }}
      >
        <div className="wrap">
          <div className="grid gap-x-[var(--gap)] gap-y-10 min-[1001px]:grid-cols-12">
            <div className="min-[1001px]:col-span-4">
              <p className="label mb-3 text-[#0E7485]">Order Water</p>
              <h2
                id="water-order-title"
                className="font-display text-[clamp(34px,4.2vw,58px)] font-[380] leading-[1.02] tracking-[-.022em] text-[#0B2545]"
              >
                Order <em className="text-[#103A6E]">Kabudho Springs.</em>
              </h2>
              <p className="mt-4 max-w-[44ch] text-[15.5px] leading-relaxed text-[#0B2545]/75">
                Pick your bottle size, quantity, and Nairobi delivery area right here. You&rsquo;ll get an instant Order ID to track delivery under My Orders — pay on delivery by M-Pesa or cash.
              </p>

              <div className="mt-7 flex flex-col gap-3 text-[15px] text-[#0B2545]">
                <a
                  href={waLink("Hi Kabudho Springs, I'd like to order spring water.")}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[46px] w-max items-center justify-center rounded-full border border-[#0B2545]/25 bg-white/65 px-5 text-[14.5px] font-semibold text-[#0B2545] no-underline transition-colors hover:border-[#0B2545] hover:bg-white"
                >
                  Or order on WhatsApp instead
                </a>
                <Link href="/orders" className="w-max font-medium text-[#103A6E] no-underline hover:underline">
                  Track my orders
                </Link>
                <a href={telLink()} className="w-max no-underline hover:underline">
                  Call {c.phone}
                </a>
                <Link href="/" className="w-max text-[#0B2545]/75 no-underline hover:text-[#0B2545] hover:underline">
                  ← Back to {site.name} eggs
                </Link>
                <p className="label mt-2 text-[#0B2545]/60">{c.hours}</p>
              </div>
            </div>

            <div className="min-[1001px]:col-span-7 min-[1001px]:col-start-6">
              <OrderForm variant="water" defaultCategory="water" />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
