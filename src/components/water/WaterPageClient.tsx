"use client";
import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { site, formatPrice, waLink } from "@/config/site";
import { selectProduct } from "@/lib/order-bus";
import OrderForm from "@/components/sections/OrderForm";
import { useLiveStock } from "@/components/stock/LiveStockProvider";
import BottleStage, { type BottleKey } from "./BottleStage";

type BasketItem = {
  key: string;
  productId: string;
  name: string;
  optionId: string;
  optionLabel: string;
  unitPrice: number;
  quantity: number;
};

const HERO_FORMATS: { key: BottleKey; label: string }[] = [
  { key: "500ml-classic", label: "500 ml" },
  { key: "500ml-sports", label: "Sports" },
  { key: "5l", label: "5 L" },
  { key: "18l", label: "18 L" },
];

const PRODUCT_TILES = [
  {
    key: "500ml-classic",
    productId: "water-500ml",
    optionId: "classic",
    optionLabel: "Classic cap",
    title: "500 ml Classic",
    subtitle: "Case of 12",
    fallbackPrice: 480,
    image: "/water/kabudho-500ml-classic.webp",
    alt: "Kabudho Springs 500 ml classic cap bottle",
  },
  {
    key: "500ml-sports",
    productId: "water-500ml",
    optionId: "sports",
    optionLabel: "Sports cap",
    title: "500 ml Sports",
    subtitle: "Case of 12",
    fallbackPrice: 480,
    image: "/water/kabudho-500ml-sports.webp",
    alt: "Kabudho Springs 500 ml sports cap bottle",
  },
  {
    key: "5l",
    productId: "water-5l",
    optionId: "room-temp",
    optionLabel: "Room temperature",
    title: "5 L Carry Bottle",
    subtitle: "Family handle",
    fallbackPrice: 180,
    image: "/water/kabudho-5l.webp",
    alt: "Kabudho Springs 5 litre spring water bottle",
  },
  {
    key: "18l",
    productId: "water-18l",
    optionId: "refill",
    optionLabel: "Refill exchange",
    title: "18 L Dispenser",
    subtitle: "Returnable jug",
    fallbackPrice: 450,
    image: "/water/kabudho-18l.webp",
    alt: "Kabudho Springs 18 litre dispenser bottle",
  },
];

const FEATURE_ROWS = [
  {
    num: "01",
    title: "Drawn from Protected Highland Springs.",
    body: "Naturally filtered through Kenyan volcanic rock strata and bottled directly at source with zero added minerals or chemical aftertaste.",
    image: "/water/highland-spring-editorial.webp",
    alt: "Highland spring water editorial photograph",
    imageFirst: true,
  },
  {
    num: "02",
    title: "Multi-Stage Filtration & Sealed Purity.",
    body: "Precision sediment, activated-carbon, UV, and food-grade ozone polishing keep every 500 ml bottle, 5 L jug, and 18 L dispenser crisp and balanced.",
    image: "/water/water-caustics-surface.webp",
    alt: "Clear spring water ripples and caustics",
    imageFirst: false,
  },
  {
    num: "03",
    title: "Minimal Packaging. Twice-Weekly Delivery.",
    body: "Delivered every Wednesday and Saturday across Nairobi alongside our Meadowlay routes. Pay on delivery via M-Pesa or cash — free delivery from KSh 2,000.",
    image: "/water/spring-glass-pour.webp",
    alt: "Clear highland spring water poured into glass",
    imageFirst: true,
  },
];

export default function WaterPageClient() {
  const live = useLiveStock();
  const priceOf = (productId: string, fallback: number) => live.priceFor(productId, fallback);
  const [activeBottle, setActiveBottle] = useState<BottleKey>("500ml-classic");
  const [basket, setBasket] = useState<BasketItem[]>([]);
  const [justAdded, setJustAdded] = useState<string | null>(null);

  useEffect(() => {
    if (basket.length > 0) {
      document.body.dataset.basketOpen = "true";
    } else {
      delete document.body.dataset.basketOpen;
    }
    return () => {
      delete document.body.dataset.basketOpen;
    };
  }, [basket.length]);

  const addTileToBasket = (tile: (typeof PRODUCT_TILES)[number]) => {
    const unitPrice = priceOf(tile.productId, tile.fallbackPrice);
    setBasket((prev) => {
      const existing = prev.find((b) => b.key === tile.key);
      if (existing) {
        return prev.map((b) => (b.key === tile.key ? { ...b, quantity: b.quantity + 1 } : b));
      }
      return [
        ...prev,
        {
          key: tile.key,
          productId: tile.productId,
          name: tile.title + " (" + tile.subtitle + ")",
          optionId: tile.optionId,
          optionLabel: tile.optionLabel,
          unitPrice,
          quantity: 1,
        },
      ];
    });
    setJustAdded(tile.key);
    setTimeout(() => setJustAdded((cur) => (cur === tile.key ? null : cur)), 1500);
  };

  const basketCount = useMemo(() => basket.reduce((s, b) => s + b.quantity, 0), [basket]);
  const basketTotal = useMemo(() => basket.reduce((s, b) => s + b.unitPrice * b.quantity, 0), [basket]);
  const basketSummaryText = useMemo(
    () => basket.map((b) => b.quantity + "x " + b.name + " (" + b.optionLabel + ")").join(", "),
    [basket]
  );

  const checkoutBasket = () => {
    const first = basket[0];
    if (first) {
      selectProduct({
        productId: first.productId,
        option: first.optionId,
        quantity: first.quantity,
        message: basket.length > 1 ? "Combined water order: " + basketSummaryText : undefined,
      });
    }
    const el = document.getElementById("water-order");
    if (el) el.scrollIntoView({ behavior: "smooth" });
  };

  const orderSingle = (tile: (typeof PRODUCT_TILES)[number]) => {
    selectProduct({ productId: tile.productId, option: tile.optionId, quantity: 1 });
    const el = document.getElementById("water-order");
    if (el) el.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <div className="min-h-screen bg-white text-[#111113] font-sans antialiased">
      {/* Minimal product sub-navigation inspired by Reference 5 */}
      <div className="border-b border-[#ECECEF] bg-[#F5F5F7]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1120px] items-center justify-between px-5 py-3.5 sm:px-8">
          <Link
            href="/"
            className="text-[11px] font-medium uppercase tracking-[0.16em] text-[#6E6E73] no-underline transition-colors hover:text-[#111113]"
          >
            ← Meadowlay
          </Link>
          <nav
            aria-label="Kabudho Springs sections"
            className="hidden items-center gap-7 text-[11px] font-medium uppercase tracking-[0.16em] text-[#6E6E73] sm:flex"
          >
            <a href="#water-features" className="no-underline transition-colors hover:text-[#111113]">
              Source
            </a>
            <a href="#products" className="no-underline transition-colors hover:text-[#111113]">
              Formats
            </a>
            <a href="#water-order" className="no-underline transition-colors hover:text-[#111113]">
              Order
            </a>
            <a
              href={waLink("Hi Kabudho Springs, I'd like wholesale / office water rates.")}
              target="_blank"
              rel="noopener noreferrer"
              className="no-underline transition-colors hover:text-[#111113]"
            >
              Wholesale
            </a>
          </nav>
          <a
            href="#water-order"
            className="inline-flex items-center gap-1.5 text-[11.5px] font-medium text-[#111113] no-underline"
          >
            <span>Order</span>
            {basketCount > 0 && (
              <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#111113] px-1.5 text-[10.5px] text-white">
                {basketCount}
              </span>
            )}
          </a>
        </div>
      </div>

      {/* HERO — Clean light studio grey, big two-tone headline (black then silver-grey), large bottle stage */}
      <section
        id="water-hero"
        className="bg-gradient-to-b from-[#F5F5F7] via-[#F4F4F6] to-white pb-14 pt-10 sm:pb-20 sm:pt-16"
      >
        <div className="mx-auto grid max-w-[1120px] grid-cols-1 items-center gap-10 px-5 sm:px-8 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-6">
            <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-[#86868B]">
              Kabudho Springs · Highland Spring Water
            </p>
            <h1
              id="water-hero-title"
              className="mt-4 font-sans text-[44px] font-medium leading-[1.03] tracking-[-0.04em] text-[#111113] sm:text-[60px] lg:text-[68px]"
            >
              Bottled
              <br />
              at Source.
              <span className="block font-normal text-[#9A9AA0]">
                Drink the
                <br />
                Calm.
              </span>
            </h1>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <a
                href="#products"
                className="inline-flex min-h-[46px] items-center gap-2.5 rounded-full bg-white px-6 text-[13.5px] font-medium text-[#111113] no-underline shadow-[0_8px_24px_-8px_rgba(17,17,19,0.14)] ring-1 ring-black/[0.06] transition-all hover:bg-[#111113] hover:text-white"
              >
                <span>Explore Formats</span>
                <span aria-hidden="true">↗</span>
              </a>
              <a
                href="#water-order"
                className="inline-flex min-h-[46px] items-center rounded-full px-5 text-[13.5px] font-medium text-[#6E6E73] no-underline transition-colors hover:text-[#111113]"
              >
                Order Delivery
              </a>
            </div>

            {/* Clean minimal format switcher */}
            <div className="mt-8 inline-flex flex-wrap items-center gap-1.5 rounded-full bg-white/80 p-1 ring-1 ring-black/[0.06]">
              {HERO_FORMATS.map((fmt) => (
                <button
                  key={fmt.key}
                  type="button"
                  onClick={() => setActiveBottle(fmt.key)}
                  className={"rounded-full px-3.5 py-1.5 text-[12px] font-medium transition-colors " + (activeBottle === fmt.key ? "bg-[#111113] text-white" : "text-[#6E6E73] hover:text-[#111113]")}
                >
                  {fmt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="mx-auto aspect-[4/4.3] w-full max-w-[480px] sm:aspect-[4/4.1]">
              <BottleStage active={activeBottle} />
            </div>
          </div>
        </div>
      </section>

      {/* ALTERNATING NUMBERED 01 / 02 / 03 FEATURE ROWS */}
      <section id="water-features" className="bg-white py-14 sm:py-24">
        <div className="mx-auto max-w-[1040px] space-y-16 px-5 sm:space-y-24 sm:px-8">
          {FEATURE_ROWS.map((row) => (
            <div
              key={row.num}
              className="grid grid-cols-1 items-center gap-8 md:grid-cols-12 md:gap-12"
            >
              <div
                className={"md:col-span-7 " + (row.imageFirst ? "md:order-1" : "md:order-2")}
              >
                <div className="relative aspect-[16/10] w-full overflow-hidden rounded-[24px] bg-[#F2F2F4]">
                  <Image
                    src={row.image}
                    alt={row.alt}
                    fill
                    sizes="(max-width: 768px) 100vw, 58vw"
                    className="object-cover"
                  />
                </div>
              </div>
              <div
                className={"md:col-span-5 " + (row.imageFirst ? "md:order-2" : "md:order-1")}
              >
                <span className="font-sans text-[38px] font-light leading-none tracking-[-0.04em] text-[#111113] sm:text-[46px]">
                  {row.num}
                </span>
                <h2 className="mt-4 font-sans text-[24px] font-medium leading-[1.18] tracking-[-0.025em] text-[#111113] sm:text-[28px]">
                  {row.title}
                </h2>
                <p className="mt-3 text-[14.5px] leading-[1.65] text-[#6E6E73]">
                  {row.body}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ROW OF 4 PRODUCT TILES WITH REAL PRICES */}
      <section id="products" className="bg-white pb-16 pt-4 sm:pb-24">
        <div className="mx-auto max-w-[1040px] px-5 sm:px-8">
          <div className="mb-8 flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
            <div>
              <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-[#86868B]">
                Formats & Prices
              </p>
              <h2
                id="water-products-title"
                className="mt-2 font-sans text-[28px] font-medium tracking-[-0.03em] text-[#111113] sm:text-[34px]"
              >
                Choose your pack.
              </h2>
            </div>
            <p className="text-[13.5px] text-[#6E6E73]">
              Free Nairobi delivery on combined orders from KSh 2,000.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4 sm:gap-5 lg:grid-cols-4">
            {PRODUCT_TILES.map((tile) => {
              const price = priceOf(tile.productId, tile.fallbackPrice);
              const soldOut = !live.availableFor(tile.productId);
              const added = justAdded === tile.key;
              return (
                <article
                  key={tile.key}
                  className="flex flex-col rounded-[22px] bg-[#F5F5F7] p-4 transition-colors hover:bg-[#EFEFF2] sm:p-5"
                >
                  <div className="relative mx-auto aspect-square w-full max-w-[160px]">
                    <Image
                      src={tile.image}
                      alt={tile.alt}
                      fill
                      sizes="(max-width: 640px) 44vw, 22vw"
                      className="object-contain"
                    />
                  </div>
                  <div className="mt-4 flex flex-1 flex-col items-center text-center">
                    <h3 className="text-[14px] font-medium text-[#111113] sm:text-[15px]">
                      {tile.title}
                    </h3>
                    <p className="mt-0.5 text-[12px] text-[#86868B]">{tile.subtitle}</p>
                    <p className="mt-2 font-sans text-[14.5px] font-semibold text-[#111113]">
                      {formatPrice(price)}
                    </p>
                  </div>
                  <div className="mt-4 flex gap-2">
                    <button
                      type="button"
                      disabled={soldOut}
                      onClick={() => addTileToBasket(tile)}
                      className="min-h-[38px] flex-1 rounded-full bg-white px-3 text-[12px] font-medium text-[#111113] ring-1 ring-black/[0.08] transition-colors hover:bg-[#111113] hover:text-white disabled:opacity-40"
                    >
                      {soldOut ? "Sold out" : added ? "Added ✓" : "+ Add"}
                    </button>
                    <button
                      type="button"
                      disabled={soldOut}
                      onClick={() => orderSingle(tile)}
                      className="min-h-[38px] rounded-full bg-[#111113] px-3 text-[12px] font-medium text-white transition-opacity hover:opacity-85 disabled:opacity-40"
                    >
                      Order
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* SOFT CLOSING BANNER (inspired by Reference 5 bottom card) */}
      <section className="bg-white pb-16 sm:pb-24">
        <div className="mx-auto max-w-[1040px] px-5 sm:px-8">
          <div className="relative overflow-hidden rounded-[28px] bg-gradient-to-r from-[#F2F2F4] via-[#EFEFF2] to-[#F7F7F9] px-7 py-10 ring-1 ring-black/[0.04] sm:flex sm:items-center sm:justify-between sm:px-12 sm:py-12">
            <div className="max-w-[460px]">
              <h2 className="font-sans text-[28px] font-medium leading-[1.12] tracking-[-0.03em] text-[#111113] sm:text-[36px]">
                Pure Highland Water.
                <br />
                <span className="text-[#6E6E73]">Delivered Twice Weekly.</span>
              </h2>
              <p className="mt-3 text-[14px] text-[#6E6E73]">
                Wednesday & Saturday Nairobi routes — Westlands, Kilimani, Karen, Lavington, Runda, Gigiri & Kiambu.
              </p>
            </div>
            <div className="mt-6 flex flex-wrap items-center gap-3 sm:mt-0">
              <a
                href="#water-order"
                className="inline-flex min-h-[46px] items-center gap-2 rounded-full bg-white px-6 text-[13.5px] font-medium text-[#111113] no-underline shadow-[0_8px_24px_-8px_rgba(17,17,19,0.14)] ring-1 ring-black/[0.06] transition-colors hover:bg-[#111113] hover:text-white"
              >
                <span>Order Now</span>
                <span aria-hidden="true">↗</span>
              </a>
              <a
                href={waLink("Hi Kabudho Springs, I'd like to schedule a water delivery.")}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[46px] items-center rounded-full border border-black/15 px-5 text-[13px] font-medium text-[#111113] no-underline transition-colors hover:bg-white"
              >
                WhatsApp
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* ORDER FORM SECTION (preserves full live ordering & M-Pesa/cash checkout) */}
      <section id="water-order" className="border-t border-[#ECECEF] bg-[#F8F8FA] py-16 sm:py-20">
        <div className="mx-auto max-w-[1040px] px-5 sm:px-8">
          <div className="mb-8 max-w-[540px]">
            <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-[#86868B]">
              Direct Delivery
            </p>
            <h2
              id="water-order-title"
              className="mt-2 font-sans text-[28px] font-medium tracking-[-0.03em] text-[#111113] sm:text-[34px]"
            >
              Reserve your Kabudho Springs delivery.
            </h2>
            <p className="mt-2 text-[14px] text-[#6E6E73]">
              {site.water.note}
            </p>
          </div>
          <OrderForm variant="water" defaultCategory="water" />
        </div>
      </section>

      {/* FLOATING MULTI-PACK BASKET BAR */}
      {basket.length > 0 && (
        <div
          data-basket-bar
          role="region"
          aria-label="Multi-pack order summary"
          className="fixed bottom-4 left-1/2 z-[42] flex w-[min(92vw,600px)] -translate-x-1/2 flex-wrap items-center justify-between gap-3 rounded-full border border-black/10 bg-white/95 px-5 py-3 text-[#111113] shadow-[0_18px_44px_-16px_rgba(17,17,19,0.28)] backdrop-blur-md"
        >
          <div className="min-w-0 pl-1">
            <p className="text-[11.5px] text-[#6E6E73]">
              {basketCount} {basketCount === 1 ? "pack" : "packs"} selected
            </p>
            <p data-basket-total className="font-sans text-[18px] font-semibold leading-tight text-[#111113]">
              {formatPrice(basketTotal)}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              data-basket-checkout
              onClick={checkoutBasket}
              className="inline-flex h-9 items-center justify-center rounded-full bg-[#111113] px-4 text-[12.5px] font-medium text-white transition-opacity hover:opacity-85"
            >
              Checkout →
            </button>
            <a
              href={waLink("Hi Kabudho Springs, I'd like to place a water order: " + basketSummaryText)}
              target="_blank"
              rel="noopener noreferrer"
              data-basket-whatsapp
              className="inline-flex h-9 items-center justify-center rounded-full border border-black/15 bg-white px-3.5 text-[12.5px] font-medium text-[#111113] no-underline transition-colors hover:bg-[#F5F5F7]"
            >
              WhatsApp
            </a>
            <button
              type="button"
              onClick={() => setBasket([])}
              aria-label="Clear order basket"
              className="grid h-9 w-8 place-items-center text-[16px] text-[#6E6E73] hover:text-[#111113]"
            >
              ×
            </button>
          </div>
        </div>
      )}
    </div>
  );
}