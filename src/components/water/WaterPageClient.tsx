"use client";
import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { site, formatPrice, productOptions, telLink, waLink, type Product } from "@/config/site";
import { selectProduct } from "@/lib/order-bus";
import { scrollToId } from "@/lib/scroll";
import BottleStage, { type BottleKey } from "@/components/water/BottleStage";
import OrderForm from "@/components/sections/OrderForm";

const SIZE_TAB: Record<string, string> = {
  "water-500ml": "500 ml",
  "water-5l": "5 L",
  "water-18l": "18 L",
};

const LINEUP_IMAGE: Record<string, string> = {
  "water-500ml": "/water/kabudho-500ml-classic.webp",
  "water-5l": "/water/kabudho-5l.webp",
  "water-18l": "/water/kabudho-18l.webp",
};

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
  const activeOpts = productOptions(activeProduct);
  const activeOptionId = selectedOptions[activeProduct.id] ?? activeOpts[0]?.id ?? "";

  const activeBottleKey: BottleKey =
    activeProduct.id === "water-5l"
      ? "5l"
      : activeProduct.id === "water-18l"
        ? "18l"
        : selectedOptions["water-500ml"] === "sports"
          ? "500ml-sports"
          : "500ml-classic";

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
    <div className="min-h-dvh bg-[#F8F7F4] text-[#14181D]">
      {/* 1. Asymmetric Editorial Magazine Hero + Real Studio Bottle Stage */}
      <section aria-labelledby="water-hero-title" className="border-b border-[#14181D]/10 pt-16">
        <div className="wrap py-8 min-[901px]:py-10">
          <div className="grid items-center gap-8 min-[901px]:grid-cols-12 min-[901px]:gap-12">
            {/* Left: Real Kabudho Springs Studio Photography on #EFF2F4 Limestone */}
            <div className="relative h-[340px] border border-[#14181D]/8 bg-[#EFF2F4] min-[561px]:h-[400px] min-[901px]:col-span-6 min-[901px]:h-[min(430px,calc(100dvh-120px))] min-[901px]:min-h-[360px]">
              <BottleStage active={activeBottleKey} />
            </div>

            {/* Right: Crisp Editorial Typography & Underlined Selectors */}
            <div className="flex flex-col justify-center min-[901px]:col-span-6">
              <p className="font-mono text-[11px] uppercase tracking-[.14em] text-[#5A626B]">
                Highland Natural Spring Water · Kenya
              </p>
              <h1
                id="water-hero-title"
                className="mt-3 font-display text-[clamp(34px,4.1vw,54px)] font-light leading-[1.04] tracking-[-.025em] text-[#14181D]"
              >
                Kabudho Springs — <em className="text-[#163A63]">Drink the Calm.</em>
              </h1>
              <p className="mt-4 max-w-[46ch] text-[15.5px] leading-relaxed text-[#5A626B]">
                Naturally filtered highland spring water, sealed at source in clear PET and delivered across Nairobi on Wednesdays and Saturdays.
              </p>

              {/* Underlined Size Selector (no pill clutter) */}
              <div className="mt-7 border-b border-[#14181D]/12" role="tablist" aria-label="Select bottle size">
                <div className="flex items-center gap-8">
                  {products.map((p) => {
                    const isActive = p.id === activeProduct.id;
                    const key = p.id === "water-500ml" ? "500ml" : p.id === "water-5l" ? "5l" : "18l";
                    return (
                      <button
                        key={p.id}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        data-water-tab={key}
                        onClick={() => setActiveId(p.id)}
                        className={
                          "relative pb-3 text-[15px] transition-colors " +
                          (isActive
                            ? "font-medium text-[#14181D] after:absolute after:inset-x-0 after:-bottom-px after:h-[2px] after:bg-[#163A63]"
                            : "text-[#5A626B] hover:text-[#14181D]")
                        }
                      >
                        {SIZE_TAB[p.id]}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Active Format Details & Option Toggle */}
              <div className="mt-5">
                <div className="flex items-baseline justify-between gap-4">
                  <h2 className="font-display text-[22px] font-normal text-[#14181D]">
                    {activeProduct.name.replace("Kabudho Springs ", "")}
                  </h2>
                  <p className="whitespace-nowrap font-display text-[22px] font-normal text-[#14181D]">
                    {formatPrice(activeProduct.price)}
                    {activeProduct.unit && (
                      <span className="ml-1.5 font-sans text-[13px] text-[#5A626B]">
                        / {activeProduct.unit}
                      </span>
                    )}
                  </p>
                </div>

                <p className="mt-2 max-w-[46ch] text-[14.5px] leading-relaxed text-[#5A626B]">
                  {activeProduct.description}
                </p>

                <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-5" aria-label={activeProduct.optionLabel ?? "Option"}>
                    {activeOpts.map((opt) => {
                      const picked = activeOptionId === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          data-option-toggle={opt.id}
                          onClick={() => chooseOption(activeProduct.id, opt.id)}
                          className={
                            "border-b pb-0.5 text-[14px] transition-colors " +
                            (picked
                              ? "border-[#163A63] font-medium text-[#14181D]"
                              : "border-transparent text-[#5A626B] hover:text-[#14181D]")
                          }
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>

                  <button
                    type="button"
                    data-order-water={activeProduct.id}
                    onClick={() => orderProduct(activeProduct)}
                    className="inline-flex h-11 items-center justify-center bg-[#14181D] px-7 text-[14px] font-medium text-[#F8F7F4] transition-colors hover:bg-[#163A63]"
                  >
                    Order this pack
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Open 3-Column Editorial Lineup Strip */}
      <section aria-labelledby="water-lineup-title" className="border-b border-[#14181D]/10 bg-[#FFFFFF] py-16 min-[901px]:py-20">
        <div className="wrap">
          <div className="mb-10 flex flex-col gap-2 min-[761px]:flex-row min-[761px]:items-end min-[761px]:justify-between">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[.14em] text-[#5A626B]">The Lineup</p>
              <h2 id="water-lineup-title" className="mt-2 font-display text-[clamp(28px,3.2vw,42px)] font-light tracking-[-.02em] text-[#14181D]">
                Three formats, one spring.
              </h2>
            </div>
            <p className="max-w-[40ch] text-[14.5px] text-[#5A626B]">
              Select any bottle to inspect it above or place an order directly for Wednesday or Saturday delivery.
            </p>
          </div>

          <div className="grid divide-y divide-[#14181D]/10 border-y border-[#14181D]/10 min-[761px]:grid-cols-3 min-[761px]:divide-x min-[761px]:divide-y-0">
            {products.map((item) => {
              const imgSrc = LINEUP_IMAGE[item.id] ?? "/water/kabudho-500ml-classic.webp";
              return (
                <article
                  key={item.id}
                  className="flex flex-col py-8 min-[761px]:px-7 first:min-[761px]:pl-0 last:min-[761px]:pr-0"
                >
                  <button
                    type="button"
                    onClick={() => {
                      setActiveId(item.id);
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }}
                    className="group relative aspect-[4/5] w-full overflow-hidden bg-[#EFF2F4] text-left"
                  >
                    <Image
                      src={imgSrc}
                      alt={item.image.alt}
                      fill
                      sizes="(max-width: 760px) 92vw, 30vw"
                      className="object-contain p-4 transition-transform duration-700 ease-[cubic-bezier(.22,1,.36,1)] group-hover:scale-[1.03]"
                    />
                  </button>
                  <div className="mt-5 flex items-baseline justify-between gap-3">
                    <h3 className="font-display text-[22px] font-normal text-[#14181D]">
                      {item.name.replace("Kabudho Springs ", "")}
                    </h3>
                    <p className="whitespace-nowrap font-mono text-[14px] text-[#14181D]">
                      {formatPrice(item.price)}
                    </p>
                  </div>
                  <p className="mt-1 font-mono text-[11px] uppercase tracking-[.1em] text-[#5A626B]">
                    {item.unit}
                  </p>
                  <p className="mt-3 text-[14.5px] leading-relaxed text-[#5A626B]">
                    {item.description}
                  </p>
                  <button
                    type="button"
                    onClick={() => orderProduct(item)}
                    className="mt-5 w-max border-b border-[#14181D] pb-0.5 text-[14px] font-medium text-[#14181D] transition-colors hover:border-[#163A63] hover:text-[#163A63]"
                  >
                    Order {SIZE_TAB[item.id]} →
                  </button>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* 3. Quiet Provenance & Purity Band (3 metrics separated by thin 1px rules) */}
      <section className="border-b border-[#14181D]/10 bg-[#F8F7F4] py-16">
        <div className="wrap">
          <div className="grid gap-8 min-[761px]:grid-cols-3 min-[761px]:divide-x min-[761px]:divide-[#14181D]/12">
            <div className="min-[761px]:pr-8">
              <p className="font-mono text-[11px] uppercase tracking-[.14em] text-[#5A626B]">Source</p>
              <p className="mt-2 font-display text-[26px] font-light text-[#14181D]">pH 7.4 Balanced</p>
              <p className="mt-2 text-[14.5px] leading-relaxed text-[#5A626B]">
                Naturally filtered through highland rock for a clean, low-mineral palate with no synthetic aftertaste.
              </p>
            </div>
            <div className="min-[761px]:px-8">
              <p className="font-mono text-[11px] uppercase tracking-[.14em] text-[#5A626B]">Bottling</p>
              <p className="mt-2 font-display text-[26px] font-light text-[#14181D]">Sealed at Source</p>
              <p className="mt-2 text-[14.5px] leading-relaxed text-[#5A626B]">
                Tamper-evident clear PET bottles and 18 L dispenser carboys packed fresh for home and office use.
              </p>
            </div>
            <div className="min-[761px]:pl-8">
              <p className="font-mono text-[11px] uppercase tracking-[.14em] text-[#5A626B]">Delivery</p>
              <p className="mt-2 font-display text-[26px] font-light text-[#14181D]">Wednesdays &amp; Saturdays</p>
              <p className="mt-2 text-[14.5px] leading-relaxed text-[#5A626B]">
                Delivered across Nairobi between 9 a.m. and 6 p.m. EAT. Pay on delivery by M-Pesa or cash.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 4. Clean Architectural On-Page Order Section (#water-order) */}
      <section id="water-order" aria-labelledby="water-order-title" className="bg-[#FFFFFF] py-16 min-[901px]:py-24">
        <div className="wrap">
          <div className="grid gap-10 min-[1001px]:grid-cols-12">
            <div className="min-[1001px]:col-span-4">
              <p className="font-mono text-[11px] uppercase tracking-[.14em] text-[#5A626B]">Order Water</p>
              <h2
                id="water-order-title"
                className="mt-2 font-display text-[clamp(32px,3.8vw,48px)] font-light leading-[1.05] tracking-[-.02em] text-[#14181D]"
              >
                Order <em className="text-[#163A63]">Kabudho Springs.</em>
              </h2>
              <p className="mt-4 max-w-[40ch] text-[15px] leading-relaxed text-[#5A626B]">
                Choose your format, quantity, and Nairobi delivery area. You&rsquo;ll receive an Order ID immediately to track delivery under My Orders.
              </p>

              <div className="mt-8 flex flex-col gap-3 border-t border-[#14181D]/10 pt-6 text-[14.5px] text-[#14181D]">
                <a
                  href={waLink("Hi Kabudho Springs, I'd like to order spring water.")}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-max border-b border-[#14181D] pb-0.5 font-medium no-underline hover:border-[#163A63] hover:text-[#163A63]"
                >
                  Order on WhatsApp instead →
                </a>
                <Link href="/orders" className="w-max text-[#5A626B] no-underline hover:text-[#14181D]">
                  Track my orders
                </Link>
                <a href={telLink()} className="w-max text-[#5A626B] no-underline hover:text-[#14181D]">
                  {c.phone}
                </a>
                <Link href="/" className="w-max text-[#5A626B] no-underline hover:text-[#14181D]">
                  ← Return to {site.name}
                </Link>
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
