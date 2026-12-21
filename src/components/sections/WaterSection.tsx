"use client";
import { useMemo, useState } from "react";
import { site, formatPrice, productOptions, type Product } from "@/config/site";
import { Section, SectionHeading } from "@/components/ui/Section";
import { Button } from "@/components/ui/Button";
import { selectProduct } from "@/lib/order-bus";
import { scrollToId } from "@/lib/scroll";
import WaterBottle3D, { type BottleSize, type CapStyle } from "@/components/three/WaterBottle3D";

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

/** Interactive 3D Kabudho Springs water showcase wired directly into the site's order form. */
export default function WaterSection() {
  const w = site.water;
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
    for (const p of products) {
      init[p.id] = productOptions(p)[0]?.id ?? "";
    }
    return init;
  });

  if (!site.features.waterSection || !products.length) return null;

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
    scrollToId("order");
  };

  return (
    <Section id={w.id} aria-labelledby="water-title" className="border-y border-line/60 bg-gradient-to-b from-[#f3faff] via-cream to-cream">
      <div className="flex flex-col gap-4 min-[901px]:flex-row min-[901px]:items-end min-[901px]:justify-between">
        <SectionHeading
          id="water-title"
          label={w.label}
          title={w.title}
          titleEm={w.titleEm}
          intro={w.intro}
          className="!mb-0"
        />
        <p className="max-w-[38ch] text-[14.5px] leading-relaxed text-brown-soft min-[901px]:pb-1">
          {w.story}
        </p>
      </div>

      <div className="mt-8 grid gap-6 min-[901px]:mt-10 min-[901px]:grid-cols-12 min-[901px]:items-start">
        {/* Left: Interactive 3D Bottle Stage */}
        <div className="relative flex flex-col overflow-hidden rounded-3xl border border-[#1E9BD7]/25 bg-gradient-to-b from-[#e4f4fd] via-[#f5fbff] to-[#dff1fb] shadow-[0_24px_60px_-34px_rgba(13,52,110,0.3)] min-[901px]:sticky min-[901px]:top-[calc(var(--nav-h)+14px)] min-[901px]:col-span-6">
          {/* Top size switcher + 500ml cap toggle */}
          <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 px-4 pt-4 min-[561px]:px-5 min-[561px]:pt-5">
            <div className="inline-flex rounded-full border border-[#0D346E]/12 bg-white/85 p-1 backdrop-blur-md" role="tablist" aria-label="Bottle size">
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
                        ? "bg-[#0D346E] text-white shadow-sm"
                        : "text-[#0D346E]/75 hover:text-[#0D346E]")
                    }
                  >
                    {SIZE_LABEL[sz]}
                  </button>
                );
              })}
            </div>

            {activeSize === "500ml" && (
              <div className="inline-flex rounded-full border border-[#0D346E]/12 bg-white/80 p-1 backdrop-blur-md" aria-label="500 ml cap style">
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
                        (active ? "bg-[#22A8DF] text-white" : "text-[#0D346E]/75 hover:text-[#0D346E]")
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
          <div className="relative h-[300px] w-full min-[561px]:h-[340px] min-[901px]:h-[min(365px,calc(100dvh-205px))] min-[901px]:min-h-[300px]">
            {/* Subtle radial highland mist glow behind bottle */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  "radial-gradient(circle at 50% 48%, rgba(255,255,255,0.85) 0%, rgba(36,168,223,0.12) 48%, transparent 74%)",
              }}
            />
            <WaterBottle3D size={activeSize} capStyle={capStyle} />
          </div>

          {/* Bottom HUD strip */}
          <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 border-t border-[#0D346E]/10 bg-white/65 px-5 py-3 text-[12.5px] text-[#0D346E] backdrop-blur-sm">
            <span className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[.08em] text-[#0D346E]/75">
              <span className="inline-block h-2 w-2 rounded-full bg-[#22A8DF]" aria-hidden="true" />
              Drag to rotate 360°
            </span>
            <span className="font-mono text-[12px] font-medium">
              {SIZE_LABEL[activeSize]} · {formatPrice(activeProduct.price)}
              {activeProduct.unit ? " / " + activeProduct.unit : ""}
            </span>
          </div>
        </div>

        {/* Right: Clickable Kabudho Springs Product Cards */}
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
                  "group relative cursor-pointer rounded-2xl border p-5 transition-all duration-200 " +
                  (isActive
                    ? "border-[#1E9BD7] bg-white/95 shadow-[0_14px_34px_-22px_rgba(13,52,110,0.45)] ring-1 ring-[#1E9BD7]/30"
                    : "border-line bg-white/55 hover:border-[#1E9BD7]/55 hover:bg-white/80")
                }
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-[#e6f5fc] px-2.5 py-0.5 font-mono text-[11px] font-medium uppercase tracking-[.07em] text-[#0D346E]">
                        {SIZE_LABEL[sz]}
                      </span>
                      {item.badge && (
                        <span className="rounded-full bg-accent/85 px-2.5 py-0.5 font-mono text-[10.5px] font-medium uppercase tracking-[.07em] text-brown">
                          {item.badge}
                        </span>
                      )}
                    </div>
                    <h3 className="mt-1.5 font-display text-[20px] font-normal leading-tight tracking-[-.015em] text-brown min-[561px]:text-[22px]">
                      {item.name}
                    </h3>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="whitespace-nowrap font-mono text-[17px] font-medium text-[#0D346E]">
                      {formatPrice(item.price)}
                    </p>
                    {item.unit && <p className="label mt-0.5 text-[11px] text-brown-soft">{item.unit}</p>}
                  </div>
                </div>

                <p className="mt-2 text-[14.5px] leading-relaxed text-brown-soft">{item.description}</p>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-line/60 pt-3.5">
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
                              ? "border-[#0D346E] bg-[#0D346E] text-white"
                              : "border-line bg-cream/60 text-brown hover:border-[#0D346E]/50")
                          }
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>

                  <Button
                    variant="dark"
                    size="sm"
                    data-order-water={item.id}
                    onClick={(e) => {
                      e.stopPropagation();
                      orderProduct(item);
                    }}
                  >
                    Order now
                  </Button>
                </div>
              </article>
            );
          })}
        </div>
      </div>

      {/* Bottom highlights strip */}
      <div className="mt-8 flex flex-wrap items-center justify-between gap-6 border-t border-line/70 pt-6">
        <dl className="flex flex-wrap gap-x-10 gap-y-3">
          {w.highlights.map((h) => (
            <div key={h.label}>
              <dt className="label text-[11px] text-brown-soft">{h.label}</dt>
              <dd className="mt-0.5 text-[15px] font-medium text-brown">{h.value}</dd>
            </div>
          ))}
        </dl>
        <p className="max-w-[44ch] text-[13.5px] text-brown-soft">{w.note}</p>
      </div>
    </Section>
  );
}
