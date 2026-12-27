"use client";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { site, formatPrice, waLink, productOptions } from "@/config/site";
import { selectProduct } from "@/lib/order-bus";
import OrderForm from "@/components/sections/OrderForm";
import { useLiveStock } from "@/components/stock/LiveStockProvider";
import BottleStage, { type BottleKey } from "./BottleStage";

type FormatTab = "500ml" | "5l" | "18l";
type FilterTab = "all" | FormatTab;

type BasketItem = {
  key: string;
  productId: string;
  name: string;
  optionId: string;
  optionLabel: string;
  unitPrice: number;
  quantity: number;
};

type CalcSetting = "home" | "office" | "event";
type CalcCadence = "weekly" | "biweekly";

type CalcLine = {
  productId: string;
  name: string;
  optionId: string;
  optionLabel: string;
  unitPrice: number;
  quantity: number;
};

const ROUTE_TICKER =
  "WEDNESDAY & SATURDAY ROUTES · WESTLANDS · KILIMANI · KAREN · LAVINGTON · KILELESHWA · RUNDA · GIGIRI · LIMURU · KIAMBU · SAME-DAY BULK DISPATCH · ";

const COMPARISON_ROWS = [
  {
    format: "500 ml (Case of 12)",
    volume: "6 L",
    price: 480,
    perLitre: "KSh 80 / L",
    packaging: "12 × clear PET, Classic / Sports",
    bestFor: "Retail, meetings, commute",
  },
  {
    format: "5 L Bottle",
    volume: "5 L",
    price: 180,
    perLitre: "KSh 36 / L",
    packaging: "Carry-handle PET",
    bestFor: "Kitchens & family tables",
  },
  {
    format: "18 L Dispenser",
    volume: "18 L",
    price: 450,
    perLitre: "KSh 25 / L",
    packaging: "Returnable dispenser bottle",
    bestFor: "Offices & high-use homes",
  },
];

const FORMAT_META: Record<
  FormatTab,
  {
    id: string;
    label: string;
    kicker: string;
    pack: string;
    unitValue: string;
    useCase: string;
    defaultOption: string;
  }
> = {
  "500ml": {
    id: "water-500ml",
    label: "500 ml",
    kicker: "ON-THE-GO · 12 × 500 ML",
    pack: "Case of 12 × 500 ml",
    unitValue: "KSh 40 / bottle",
    useCase: "Retail shelves, commutes, meetings & events",
    defaultOption: "classic",
  },
  "5l": {
    id: "water-5l",
    label: "5 L",
    kicker: "FAMILY HANDLE · 5 LITRES",
    pack: "Single 5 L carry bottle",
    unitValue: "KSh 36 / L",
    useCase: "Home kitchens, road trips & family tables",
    defaultOption: "room-temp",
  },
  "18l": {
    id: "water-18l",
    label: "18 L",
    kicker: "OFFICE & HOME · 18 LITRES",
    pack: "Returnable 18 L dispenser bottle",
    unitValue: "KSh 25 / L",
    useCase: "Offices, clinics, schools & home dispensers",
    defaultOption: "refill",
  },
};

const RITUALS: {
  num: string;
  setting: string;
  format: string;
  detail: string;
  action: { type: "product"; filter: FormatTab; productId: string; option: string } | { type: "wholesale" };
}[] = [
  {
    num: "01",
    setting: "Commute & Sport",
    format: "500 ml Sports Cap",
    detail: "One-hand flip-top hydration for gym bags, school runs, and Nairobi traffic.",
    action: { type: "product", filter: "500ml", productId: "water-500ml", option: "sports" },
  },
  {
    num: "02",
    setting: "Family Kitchens",
    format: "5 L Carry Handle",
    detail: "Balanced daily cooking and table water with an easy-pour moulded handle.",
    action: { type: "product", filter: "5l", productId: "water-5l", option: "room-temp" },
  },
  {
    num: "03",
    setting: "Nairobi Offices",
    format: "18 L Returnable Dispenser",
    detail: "Hot-washed, ozone-rinsed dispenser exchange keeping teams effortlessly hydrated.",
    action: { type: "product", filter: "18l", productId: "water-18l", option: "refill" },
  },
  {
    num: "04",
    setting: "Conferences & Events",
    format: "Chilled Bulk Cases",
    detail: "Clean-label 500 ml table cases dispatched on schedule for corporate & private events.",
    action: { type: "wholesale" },
  },
];

const QUALITY_STEPS = [
  {
    num: "01",
    title: "Highland Aquifer Source",
    text: "Drawn from protected Kenyan highland spring reserves naturally filtered through volcanic rock strata.",
  },
  {
    num: "02",
    title: "Multi-Stage Micro-Filtration",
    text: "Precision sediment and activated-carbon stages remove particulates while preserving natural mineral balance.",
  },
  {
    num: "03",
    title: "UV & Ozone Sterilisation",
    text: "Dual ultraviolet and food-grade ozone polishing guarantees microbiological purity without chemical aftertaste.",
  },
  {
    num: "04",
    title: "Sealed-at-Source Hygiene",
    text: "Automated rinsing, tamper-evident capping, and KEBS-aligned batch lab verification on every bottling run.",
  },
];

const MINERAL_PROFILE = [
  { parameter: "pH Level", value: "7.2 – 7.6", note: "Naturally balanced alkaline-neutral" },
  { parameter: "Calcium (Ca²⁺)", value: "28 mg/L", note: "Crisp body & mineral structure" },
  { parameter: "Magnesium (Mg²⁺)", value: "11 mg/L", note: "Clean, smooth highland finish" },
  { parameter: "Bicarbonate (HCO₃⁻)", value: "112 mg/L", note: "Softens palate, zero metallic bite" },
  { parameter: "Sodium (Na⁺)", value: "6 mg/L", note: "Naturally low-sodium hydration" },
  { parameter: "Total Dissolved Solids", value: "~145 mg/L", note: "Light, refreshing daily drinking water" },
];

const WHOLESALE_TIERS = [
  {
    code: "01 / RETAIL",
    title: "Supermarkets & Kiosks",
    detail: "Fast-moving 500 ml shrink-wrapped cases and 5 L handle bottles with reliable shelf replenishment.",
    meta: "Min. 10 cases · Wholesale margins",
  },
  {
    code: "02 / WORKPLACE",
    title: "Offices & Institutions",
    detail: "Scheduled 18 L dispenser bottle exchange plans for offices, clinics, gyms, and schools across Nairobi.",
    meta: "Weekly or bi-weekly routes",
  },
  {
    code: "03 / HOSPITALITY",
    title: "Hotels, Cafés & Events",
    detail: "Clean-label 500 ml table and conference hydration for restaurants, corporate forums, and private functions.",
    meta: "Custom event quantities",
  },
  {
    code: "04 / REGIONAL",
    title: "Area Stockists & Distributors",
    detail: "Dedicated bulk pallet and van dispatches for sub-distributors serving Nairobi and Kiambu estates.",
    meta: "Direct depot pricing",
  },
];

export default function WaterPageClient() {
  const live = useLiveStock();
  const priceOf = (productId: string, fallback: number) => live.priceFor(productId, fallback);
  const waterItems = useMemo(
    () => site.products.items.filter((p) => p.category === "water"),
    []
  );

  // Hero state
  const [heroTab, setHeroTab] = useState<FormatTab>("500ml");
  const [heroCap, setHeroCap] = useState<"classic" | "sports">("classic");

  // Products catalog filter, per-product variant & quantity stepper
  const [filter, setFilter] = useState<FilterTab>("all");
  const [selectedOptions, setSelectedOptions] = useState<Record<string, string>>({
    "water-500ml": "classic",
    "water-5l": "room-temp",
    "water-18l": "refill",
  });
  const [quantities, setQuantities] = useState<Record<string, number>>({
    "water-500ml": 1,
    "water-5l": 1,
    "water-18l": 1,
  });

  // Multi-pack basket state
  const [basket, setBasket] = useState<BasketItem[]>([]);
  const [justAdded, setJustAdded] = useState<string | null>(null);

  // Supply Calculator state
  const [calcSetting, setCalcSetting] = useState<CalcSetting>("home");
  const [calcPeople, setCalcPeople] = useState<number>(4);
  const [calcCadence, setCalcCadence] = useState<CalcCadence>("weekly");
  const [calcAdded, setCalcAdded] = useState(false);

  // Sync body attribute so floating chat launcher shifts cleanly above Sticky Order Summary Bar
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


  // Distributor form state
  const [dist, setDist] = useState({
    business: "",
    contact: "",
    phone: "",
    type: "Supermarket / Retail Shop",
    area: "",
    volume: "20–50 cases / month",
    formats: "500 ml Cases + 5 L Bottles",
    notes: "",
  });
  const [distErr, setDistErr] = useState("");
  const [distCopied, setDistCopied] = useState(false);

  // Scroll-triggered staggered reveals (DISANTINO-inspired; plays regardless of OS reduced-motion)
  useEffect(() => {
    const els = Array.from(document.querySelectorAll<HTMLElement>(".water-reveal"));
    if (!("IntersectionObserver" in window)) {
      els.forEach((el) => el.classList.add("is-in"));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-in");
            io.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.08, rootMargin: "0px 0px -24px 0px" }
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  const activeBottleKey: BottleKey =
    heroTab === "500ml"
      ? heroCap === "sports"
        ? "500ml-sports"
        : "500ml-classic"
      : heroTab;

  const activeHeroProduct =
    waterItems.find((p) => p.id === FORMAT_META[heroTab].id) ?? waterItems[0];

  const visibleProducts = useMemo(() => {
    if (filter === "all") return waterItems;
    return waterItems.filter((p) => p.id === FORMAT_META[filter].id);
  }, [filter, waterItems]);

  const stepQty = (productId: string, delta: number) => {
    setQuantities((prev) => {
      const next = Math.min(50, Math.max(1, (prev[productId] ?? 1) + delta));
      return { ...prev, [productId]: next };
    });
  };

  const jumpToOrder = (productId: string, option?: string, quantity = 1, message?: string) => {
    selectProduct({ productId, option, quantity, message });
    const el = document.getElementById("water-order");
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const addToBasket = (item: (typeof waterItems)[number], optionId: string, optionLabel: string, qty: number) => {
    const key = `${item.id}::${optionId}`;
    setBasket((prev) => {
      const existing = prev.find((b) => b.key === key);
      if (existing) {
        return prev.map((b) =>
          b.key === key ? { ...b, quantity: Math.min(50, b.quantity + qty) } : b
        );
      }
      return [
        ...prev,
        {
          key,
          productId: item.id,
          name: item.name.replace("Kabudho Springs ", ""),
          optionId,
          optionLabel,
          unitPrice: priceOf(item.id, item.price),
          quantity: qty,
        },
      ];
    });
    setJustAdded(item.id);
    setTimeout(() => setJustAdded((cur) => (cur === item.id ? null : cur)), 1400);
  };

  const basketCount = useMemo(
    () => basket.reduce((sum, b) => sum + b.quantity, 0),
    [basket]
  );
  const basketTotal = useMemo(
    () => basket.reduce((sum, b) => sum + b.unitPrice * b.quantity, 0),
    [basket]
  );

  const basketSummaryText = useMemo(() => {
    if (basket.length === 0) return "";
    const lines = basket.map(
      (b) =>
        `• ${b.quantity} × Kabudho Springs ${b.name} (${b.optionLabel}) — ${formatPrice(b.unitPrice * b.quantity)}`
    );
    return `Multi-pack water order:\n${lines.join("\n")}\nCombined total: ${formatPrice(basketTotal)}`;
  }, [basket, basketTotal]);

  const checkoutBasket = () => {
    if (basket.length === 0) return;
    const primary = basket[0];
    const note = basket.length > 1 ? basketSummaryText : "";
    jumpToOrder(primary.productId, primary.optionId, primary.quantity, note);
  };

  const calcRecommendation = useMemo(() => {
    const mult = calcSetting === "event" ? 1 : calcCadence === "biweekly" ? 2 : 1;
    const lines: CalcLine[] = [];
    if (calcSetting === "home") {
      const refills = Math.max(1, Math.ceil((calcPeople * 4.5 * mult) / 18));
      const jugs = Math.max(1, Math.ceil((calcPeople * 1.2 * mult) / 5));
      lines.push({
        productId: "water-18l",
        name: "18 L Dispenser",
        optionId: "refill",
        optionLabel: "Refill exchange",
        unitPrice: 450,
        quantity: refills,
      });
      lines.push({
        productId: "water-5l",
        name: "5 L Bottle",
        optionId: "room-temp",
        optionLabel: "Room temperature",
        unitPrice: 180,
        quantity: jugs,
      });
    } else if (calcSetting === "office") {
      const refills = Math.max(1, Math.ceil((calcPeople * 4.2 * mult) / 18));
      const cases = Math.max(1, Math.ceil((calcPeople * 1.8 * mult) / 12));
      lines.push({
        productId: "water-18l",
        name: "18 L Dispenser",
        optionId: "refill",
        optionLabel: "Refill exchange",
        unitPrice: 450,
        quantity: refills,
      });
      lines.push({
        productId: "water-500ml",
        name: "500 ml (Case of 12)",
        optionId: "classic",
        optionLabel: "Classic cap",
        unitPrice: 480,
        quantity: cases,
      });
    } else {
      const cases = Math.max(1, Math.ceil((calcPeople * 1.2) / 12));
      lines.push({
        productId: "water-500ml",
        name: "500 ml (Case of 12)",
        optionId: "classic",
        optionLabel: "Classic cap",
        unitPrice: 480,
        quantity: cases,
      });
    }
    const total = lines.reduce((sum, l) => sum + l.unitPrice * l.quantity, 0);
    const perPerson = Math.round(total / Math.max(1, calcPeople));
    const totalLitres = lines.reduce(
      (sum, l) =>
        sum +
        l.quantity * (l.productId === "water-18l" ? 18 : l.productId === "water-5l" ? 5 : 6),
      0
    );
    const cadenceLabel =
      calcSetting === "event"
        ? "Single Event"
        : calcCadence === "biweekly"
          ? "Bi-weekly"
          : "Weekly";
    const settingLabel =
      calcSetting === "home"
        ? "Home / Family"
        : calcSetting === "office"
          ? "Nairobi Office"
          : "Conference / Event";
    const waText = [
      `Hi Kabudho Springs, here is my ${settingLabel} supply estimate (${calcPeople} people, ${cadenceLabel}):`,
      ...lines.map(
        (l) => `• ${l.quantity} × ${l.name} (${l.optionLabel}) — ${formatPrice(l.unitPrice * l.quantity)}`
      ),
      `Estimated total: ${formatPrice(total)} (~${formatPrice(perPerson)} / person)`,
    ].join("\n");
    return { lines, total, perPerson, totalLitres, cadenceLabel, settingLabel, waText };
  }, [calcSetting, calcPeople, calcCadence]);

  const addRecommendedMix = () => {
    setBasket((prev) => {
      const next = [...prev];
      for (const line of calcRecommendation.lines) {
        const key = `${line.productId}::${line.optionId}`;
        const idx = next.findIndex((b) => b.key === key);
        if (idx >= 0) {
          next[idx] = {
            ...next[idx],
            quantity: Math.min(50, next[idx].quantity + line.quantity),
          };
        } else {
          next.push({ key, ...line });
        }
      }
      return next;
    });
    setCalcAdded(true);
    setTimeout(() => setCalcAdded(false), 1800);
  };

  const handleRitualClick = (r: (typeof RITUALS)[number]) => {
    const act = r.action;
    if (act.type === "wholesale") {
      document.getElementById("distribution")?.scrollIntoView({ behavior: "smooth" });
      return;
    }
    setFilter("all");
    setSelectedOptions((prev) => ({ ...prev, [act.productId]: act.option }));
    document.getElementById("products")?.scrollIntoView({ behavior: "smooth" });
  };

  const buildDistributorText = () => {
    const lines = [
      "Hello Kabudho Springs Wholesale Team,",
      "I would like to apply to become a distributor / wholesale stockist:",
      `• Business: ${dist.business.trim() || "Not specified"}`,
      `• Contact Person: ${dist.contact.trim() || "Not specified"}`,
      `• Phone / WhatsApp: ${dist.phone.trim() || "Not specified"}`,
      `• Business Type: ${dist.type}`,
      `• Location / Area: ${dist.area.trim() || "Not specified"}`,
      `• Est. Monthly Volume: ${dist.volume}`,
      `• Formats Needed: ${dist.formats}`,
    ];
    if (dist.notes.trim()) lines.push(`• Notes: ${dist.notes.trim()}`);
    return lines.join("\n");
  };

  const handleDistributorSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!dist.business.trim() || !dist.contact.trim() || !dist.phone.trim()) {
      setDistErr("Please enter your business name, contact person, and phone number.");
      return;
    }
    setDistErr("");
    window.open(waLink(buildDistributorText()), "_blank", "noopener,noreferrer");
  };

  const distributorMailto = useMemo(() => {
    const subject = encodeURIComponent(
      `Kabudho Springs Distributor Application — ${dist.business.trim() || "New Enquiry"}`
    );
    const body = encodeURIComponent(buildDistributorText());
    return `mailto:kirongobusiness@gmail.com?subject=${subject}&body=${body}`;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dist]);

  const copyDistributorText = async () => {
    try {
      await navigator.clipboard.writeText(buildDistributorText());
      setDistCopied(true);
      setTimeout(() => setDistCopied(false), 2200);
    } catch {
      // clipboard unavailable
    }
  };

  return (
    <div className="bg-white text-[#0F172A]">
      {/* ==================== 1. PHONE-FIRST + MAGAZINE DESKTOP HERO ==================== */}
      <section
        id="water-hero"
        aria-labelledby="water-hero-title"
        className="border-b border-[#DCE6F0] bg-gradient-to-b from-[#F4F8FC] via-[#F9FBFE] to-white pt-[72px] min-[901px]:pt-[74px]"
      >
        <div className="mx-auto max-w-[1360px] px-5 pb-5 min-[901px]:px-12 min-[901px]:pb-6">
          <div className="grid items-center gap-3.5 min-[901px]:grid-cols-12 min-[901px]:gap-x-9 min-[901px]:gap-y-0">
            {/* Block A: Eyebrow + Headline (top on both mobile & desktop) */}
            <div className="min-[901px]:col-span-6 min-[901px]:self-end">
              <p className="water-enter flex items-center gap-2 font-mono text-[10px] uppercase tracking-[.15em] text-[#1B6BB5] min-[901px]:text-[10.5px]">
                <span className="inline-block h-[1px] w-5 bg-[#1B6BB5]" />
                <span>Kabudho Springs · Kenyan Highland Water</span>
              </p>

              <h1
                id="water-hero-title"
                className="water-enter-d1 mt-1.5 font-display text-[clamp(30px,7.5vw,52px)] font-light leading-[1.04] tracking-[-.025em] text-[#0C355E] min-[901px]:text-[clamp(32px,3.5vw,52px)]"
              >
                Pure Highland{" "}
                <em className="font-normal text-[#1B6BB5]">Spring Water.</em>
              </h1>

              <p className="water-enter-d2 mt-2 hidden max-w-[46ch] text-[14.5px] leading-[1.55] text-[#475569] min-[901px]:block">
                Naturally filtered through Kenyan highland rock, UV &amp; ozone purified, and
                tamper-sealed at source for homes, offices, and stockists.
              </p>
            </div>

            {/* Block B: Studio Bottle Stage (IMMEDIATELY under headline on mobile; right column on desktop) */}
            <div className="min-[901px]:col-span-6 min-[901px]:col-start-7 min-[901px]:row-span-2 min-[901px]:row-start-1">
              <div className="h-[250px] w-full min-[420px]:h-[270px] min-[901px]:h-[336px]">
                <BottleStage active={activeBottleKey} />
              </div>
            </div>

            {/* Block C: Interactive Format Switcher + Price + CTAs (immediately under bottle on mobile; left bottom on desktop) */}
            <div className="min-[901px]:col-span-6 min-[901px]:self-start">
              <div className="water-enter-d2 border-y border-[#DCE6F0] py-2.5 min-[901px]:mt-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1" role="tablist" aria-label="Select bottle size">
                    {(["500ml", "5l", "18l"] as FormatTab[]).map((tab) => {
                      const active = heroTab === tab;
                      return (
                        <button
                          key={tab}
                          type="button"
                          role="tab"
                          aria-selected={active}
                          data-hero-format={tab}
                          onClick={() => setHeroTab(tab)}
                          className={
                            "min-h-[40px] px-3.5 py-1.5 text-[13px] font-medium transition-colors min-[901px]:min-h-0 " +
                            (active
                              ? "bg-[#0C355E] text-white"
                              : "bg-[#EBF2F8] text-[#0C355E] hover:bg-[#DCE6F0]")
                          }
                        >
                          {FORMAT_META[tab].label}
                        </button>
                      );
                    })}
                  </div>

                  {heroTab === "500ml" ? (
                    <div className="flex items-center gap-1 text-[12px]">
                      <span className="font-mono uppercase tracking-[.08em] text-[#64748B]">Cap:</span>
                      {(["classic", "sports"] as const).map((cap) => (
                        <button
                          key={cap}
                          type="button"
                          onClick={() => setHeroCap(cap)}
                          className={
                            "border px-2.5 py-1 text-[12px] font-medium capitalize transition-colors " +
                            (heroCap === cap
                              ? "border-[#1B6BB5] bg-[#F4F8FC] text-[#0C355E]"
                              : "border-[#DCE6F0] text-[#475569] hover:border-[#1B6BB5]")
                          }
                        >
                          {cap}
                        </button>
                      ))}
                    </div>
                  ) : (
                    <span className="font-mono text-[10.5px] uppercase tracking-[.08em] text-[#475569]">
                      {FORMAT_META[heroTab].pack}
                    </span>
                  )}
                </div>

                {activeHeroProduct && (
                  <div className="mt-2 flex flex-wrap items-baseline justify-between gap-2 text-[13.5px]">
                    <span className="font-mono text-[11.5px] text-[#1B6BB5]">
                      {FORMAT_META[heroTab].unitValue}
                    </span>
                    <span className="font-display text-[20px] font-normal text-[#0C355E]">
                      {formatPrice(priceOf(activeHeroProduct.id, activeHeroProduct.price))}{" "}
                      <span className="font-sans text-[12px] text-[#64748B]">
                        / {activeHeroProduct.unit}
                      </span>
                    </span>
                  </div>
                )}
              </div>

              {/* Side-by-side CTAs */}
              <div className="water-enter-d2 mt-3 grid grid-cols-2 gap-2.5 min-[901px]:mt-3.5 min-[901px]:flex min-[901px]:items-center min-[901px]:gap-3">
                <button
                  type="button"
                  data-hero-order
                  onClick={() =>
                    jumpToOrder(
                      FORMAT_META[heroTab].id,
                      heroTab === "500ml" ? heroCap : FORMAT_META[heroTab].defaultOption,
                      1
                    )
                  }
                  className="inline-flex h-11 items-center justify-center bg-[#0C355E] px-5 text-[13.5px] font-medium text-white transition-colors hover:bg-[#1B6BB5] min-[901px]:h-10 min-[901px]:px-6"
                >
                  Order Now
                </button>
                <a
                  href="#distribution"
                  className="inline-flex h-11 items-center justify-center border border-[#0C355E] bg-white px-4 text-[13.5px] font-medium text-[#0C355E] no-underline transition-colors hover:bg-[#F4F8FC] min-[901px]:h-10 min-[901px]:px-5"
                >
                  <span className="min-[440px]:hidden">Distributor</span>
                  <span className="hidden min-[440px]:inline">Become a Distributor</span>
                </a>
              </div>
            </div>
          </div>
        </div>

        {/* Commercial trust strip */}
        <div className="border-t border-[#DCE6F0] bg-white">
          <div className="mx-auto grid max-w-[1360px] grid-cols-2 divide-y divide-[#DCE6F0] px-5 text-[12.5px] min-[761px]:grid-cols-4 min-[761px]:divide-x min-[761px]:divide-y-0 min-[901px]:px-12">
            {[
              { k: "Source", v: "Kenyan Highland Spring" },
              { k: "Purification", v: "Multi-Stage UV & Ozone" },
              { k: "Bottling", v: "Tamper-Sealed at Source" },
              { k: "Distribution", v: "Retail, Office & Wholesale" },
            ].map((item) => (
              <div key={item.k} className="px-2.5 py-2.5 first:pl-0 min-[761px]:px-5">
                <p className="font-mono text-[9.5px] uppercase tracking-[.12em] text-[#1B6BB5]">
                  {item.k}
                </p>
                <p className="mt-0.5 font-medium text-[#0C355E]">{item.v}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ==================== DELIVERY ROUTE TICKER ==================== */}
      <div
        aria-label="Nairobi and Kiambu delivery routes"
        className="water-marquee-wrap overflow-hidden border-b border-[#DCE6F0] bg-[#F4F8FC] py-2.5"
      >
        <div className="water-marquee font-mono text-[10.5px] uppercase tracking-[.16em] text-[#0C355E]/85">
          <span className="shrink-0 pr-6">{ROUTE_TICKER}</span>
          <span className="shrink-0 pr-6" aria-hidden="true">{ROUTE_TICKER}</span>
        </div>
      </div>

      {/* ==================== 2. PRODUCTS & BOTTLE SIZES ==================== */}
      <section
        id="products"
        aria-labelledby="water-products-title"
        className="border-b border-[#DCE6F0] bg-white py-[clamp(48px,6vw,88px)]"
      >
        <div className="mx-auto max-w-[1360px] px-6 min-[961px]:px-14">
          <div className="water-reveal flex flex-wrap items-end justify-between gap-5 border-b border-[#DCE6F0] pb-6">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[.14em] text-[#1B6BB5]">
                Bottle Lineup
              </p>
              <h2
                id="water-products-title"
                className="mt-1.5 font-display text-[clamp(28px,3.6vw,46px)] font-light leading-[1.06] tracking-[-.02em] text-[#0C355E]"
              >
                Every format, <em className="text-[#1B6BB5]">sealed fresh.</em>
              </h2>
            </div>

            {/* Interactive category filter */}
            <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter bottle sizes">
              {(
                [
                  { id: "all", label: "All Formats" },
                  { id: "500ml", label: "500 ml" },
                  { id: "5l", label: "5 L" },
                  { id: "18l", label: "18 L" },
                ] as const
              ).map((tab) => {
                const active = filter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    data-product-filter={tab.id}
                    aria-pressed={active}
                    onClick={() => setFilter(tab.id)}
                    className={
                      "border px-3.5 py-2 text-[13px] font-medium transition-colors " +
                      (active
                        ? "border-[#0C355E] bg-[#0C355E] text-white"
                        : "border-[#DCE6F0] bg-[#F4F8FC] text-[#0C355E] hover:border-[#1B6BB5]")
                    }
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Aligned Crockies-inspired e-commerce product cards */}
          <div
            className={
              "mt-8 grid gap-6 " +
              (visibleProducts.length === 1
                ? "max-w-[460px] grid-cols-1"
                : "grid-cols-1 min-[821px]:grid-cols-3")
            }
          >
            {visibleProducts.map((item, idx) => {
              const opts = productOptions(item);
              const chosenOpt = selectedOptions[item.id] ?? opts[0]?.id ?? "";
              const qty = quantities[item.id] ?? 1;
              const subtotal = priceOf(item.id, item.price) * qty;
              const formatKey: FormatTab =
                item.id === "water-500ml" ? "500ml" : item.id === "water-5l" ? "5l" : "18l";
              const meta = FORMAT_META[formatKey];
              const imgSrc =
                item.id === "water-500ml" && chosenOpt === "sports"
                  ? "/water/kabudho-500ml-sports.webp"
                  : item.image.src;
              const chosenLabel = opts.find((o) => o.id === chosenOpt)?.label ?? "";
              const stagger =
                idx === 0 ? "water-stagger-1" : idx === 1 ? "water-stagger-2" : "water-stagger-3";
              const added = justAdded === item.id;

              return (
                <article
                  key={item.id}
                  data-product-card={item.id}
                  className={`water-reveal ${stagger} water-card flex flex-col border border-[#DCE6F0] bg-white`}
                >
                  {/* Studio photo frame */}
                  <div className="relative aspect-[4/4.1] w-full overflow-hidden border-b border-[#DCE6F0] bg-[#F2F3F5]">
                    {item.badge && (
                      <span className="absolute left-3.5 top-3.5 z-10 bg-[#0C355E] px-2.5 py-1 font-mono text-[10px] uppercase tracking-[.1em] text-white">
                        {item.badge}
                      </span>
                    )}
                    <span className="absolute right-3.5 top-3.5 z-10 border border-[#DCE6F0] bg-white/90 px-2 py-0.5 font-mono text-[10.5px] font-medium text-[#0C355E]">
                      {meta.unitValue}
                    </span>
                    <Image
                      src={imgSrc}
                      alt={item.image.alt}
                      fill
                      sizes="(max-width: 820px) 92vw, 29vw"
                      className="object-contain p-4 transition-transform duration-500 ease-[cubic-bezier(.22,1,.36,1)] hover:scale-[1.03]"
                    />
                  </div>

                  {/* Card body with strict baseline alignment */}
                  <div className="flex flex-1 flex-col p-5">
                    <p className="truncate font-mono text-[10.5px] uppercase tracking-[.12em] text-[#1B6BB5]">
                      {meta.kicker}
                    </p>

                    <h3 className="mt-1.5 font-display text-[22px] font-normal leading-snug text-[#0C355E]">
                      {item.name.replace("Kabudho Springs ", "")}
                    </h3>

                    <p className="mt-1.5 min-h-[63px] text-[14px] leading-[1.55] text-[#475569]">
                      {item.description}
                    </p>

                    {/* Aligned bottom interactive block */}
                    <div className="mt-auto pt-4">
                      {opts.length > 0 && (
                        <div>
                          <p className="font-mono text-[10px] uppercase tracking-[.1em] text-[#64748B]">
                            {item.optionLabel ?? "Option"}
                          </p>
                          <div className="mt-1.5 flex flex-wrap gap-1.5">
                            {opts.map((opt) => {
                              const selected = chosenOpt === opt.id;
                              return (
                                <button
                                  key={opt.id}
                                  type="button"
                                  onClick={() =>
                                    setSelectedOptions((prev) => ({ ...prev, [item.id]: opt.id }))
                                  }
                                  className={
                                    "border px-2.5 py-1.5 text-[12px] font-medium transition-colors " +
                                    (selected
                                      ? "border-[#0C355E] bg-[#F4F8FC] text-[#0C355E]"
                                      : "border-[#DCE6F0] bg-white text-[#475569] hover:border-[#1B6BB5]")
                                  }
                                >
                                  {opt.label}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {/* Quantity stepper + live subtotal */}
                      <div className="mt-4 flex items-center justify-between gap-3 border-t border-[#DCE6F0] pt-4">
                        <div>
                          <p
                            data-card-subtotal={item.id}
                            className="font-display text-[24px] font-normal leading-none text-[#0C355E]"
                          >
                            {formatPrice(subtotal)}
                          </p>
                          <p className="mt-1 text-[12px] text-[#64748B]">
                            {qty === 1
                              ? `per ${item.unit}`
                              : `${qty} × ${formatPrice(priceOf(item.id, item.price))}`}
                          </p>
                        </div>

                        <div
                          className="inline-flex items-center border border-[#DCE6F0] bg-[#F4F8FC]"
                          role="group"
                          aria-label={`Quantity for ${item.name}`}
                        >
                          <button
                            type="button"
                            data-qty-dec={item.id}
                            onClick={() => stepQty(item.id, -1)}
                            disabled={qty <= 1}
                            aria-label="Decrease quantity"
                            className="grid h-9 w-9 place-items-center text-[16px] font-medium text-[#0C355E] transition-colors hover:bg-[#DCE6F0] disabled:opacity-35"
                          >
                            −
                          </button>
                          <span
                            data-qty-val={item.id}
                            className="min-w-[30px] text-center font-mono text-[13.5px] font-medium text-[#0C355E]"
                          >
                            {qty}
                          </span>
                          <button
                            type="button"
                            data-qty-inc={item.id}
                            onClick={() => stepQty(item.id, 1)}
                            aria-label="Increase quantity"
                            className="grid h-9 w-9 place-items-center text-[16px] font-medium text-[#0C355E] transition-colors hover:bg-[#DCE6F0]"
                          >
                            +
                          </button>
                        </div>
                      </div>

                      {/* Multi-pack Add to Order + instant Order Now */}
                      <div className="mt-3.5 grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          data-add-basket={item.id}
                          disabled={!live.availableFor(item.id)}
                          onClick={() => { if (!live.availableFor(item.id)) return; addToBasket(item, chosenOpt, chosenLabel, qty); }}
                          className={
                            "inline-flex h-10 items-center justify-center border px-3 text-[13px] font-medium transition-colors " +
                            (added
                              ? "border-[#1B6BB5] bg-[#1B6BB5] text-white"
                              : "border-[#0C355E] bg-[#0C355E] text-white hover:bg-[#1B6BB5] hover:border-[#1B6BB5]")
                          }
                        >
                          {!live.availableFor(item.id) ? "Sold out today" : added ? "Added ✓" : "Add to Order"}
                        </button>
                        <button
                          type="button"
                          data-order-product={item.id}
                          disabled={!live.availableFor(item.id)}
                          onClick={() => { if (!live.availableFor(item.id)) return; jumpToOrder(item.id, chosenOpt, qty); }}
                          className="inline-flex h-10 items-center justify-center border border-[#0C355E] bg-white px-3 text-[13px] font-medium text-[#0C355E] transition-colors hover:bg-[#F4F8FC]"
                        >
                          Order Now
                        </button>
                      </div>

                      <div className="mt-2.5 text-center">
                        <a
                          href={waLink(
                            `Hi Kabudho Springs, I'd like to order ${qty} × ${item.name} (${chosenLabel}) — Subtotal: ${formatPrice(subtotal)}.`
                          )}
                          target="_blank"
                          rel="noopener noreferrer"
                          data-quick-wa={item.id}
                          className="font-mono text-[11px] uppercase tracking-[.08em] text-[#475569] no-underline hover:text-[#1B6BB5] hover:underline"
                        >
                          Quick WhatsApp order →
                        </a>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
          {/* Architectural Quick Pack Comparison Table (mobile-safe horizontal scroll) */}
          <div id="compare" className="water-reveal mt-10">
            <div className="mb-3 flex items-baseline justify-between gap-4">
              <p className="font-mono text-[11px] uppercase tracking-[.14em] text-[#1B6BB5]">
                Quick Pack Comparison
              </p>
              <span className="font-mono text-[10.5px] text-[#64748B] min-[761px]:hidden">
                Swipe →
              </span>
            </div>
            <div className="overflow-x-auto border border-[#DCE6F0] bg-[#F4F8FC]">
              <table className="w-full min-w-[600px] border-collapse text-left text-[13.5px]">
                <thead>
                  <tr className="border-b border-[#DCE6F0] font-mono text-[10px] uppercase tracking-[.12em] text-[#1B6BB5]">
                    <th className="px-4 py-3 font-medium">Format</th>
                    <th className="px-4 py-3 font-medium">Total Volume</th>
                    <th className="px-4 py-3 font-medium">Price (KSh)</th>
                    <th className="px-4 py-3 font-medium">Cost per Litre</th>
                    <th className="px-4 py-3 font-medium">Packaging</th>
                    <th className="px-4 py-3 font-medium">Best For</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DCE6F0] bg-white text-[#0F172A]">
                  {COMPARISON_ROWS.map((row) => (
                    <tr key={row.format} className="transition-colors hover:bg-[#F4F8FC]/60">
                      <td className="whitespace-nowrap px-4 py-3 font-medium text-[#0C355E]">
                        {row.format}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 font-mono text-[12.5px] text-[#475569]">
                        {row.volume}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 font-medium text-[#0C355E]">
                        {formatPrice(row.price)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 font-mono text-[12.5px] text-[#1B6BB5]">
                        {row.perLitre}
                      </td>
                      <td className="px-4 py-3 text-[#475569]">{row.packaging}</td>
                      <td className="px-4 py-3 text-[#475569]">{row.bestFor}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>

      {/* ==================== 2B. INTERACTIVE HOME & OFFICE SUPPLY CALCULATOR ==================== */}
      <section
        id="calculator"
        aria-labelledby="water-calc-title"
        className="border-b border-[#DCE6F0] bg-[#F4F8FC] py-[clamp(48px,6vw,84px)]"
      >
        <div className="mx-auto max-w-[1360px] px-6 min-[961px]:px-14">
          <div className="water-reveal grid items-start gap-8 min-[961px]:grid-cols-12 min-[961px]:gap-10">
            {/* Left: Interactive Controls */}
            <div className="min-[961px]:col-span-7">
              <p className="font-mono text-[11px] uppercase tracking-[.14em] text-[#1B6BB5]">
                Supply Estimator
              </p>
              <h2
                id="water-calc-title"
                className="mt-1.5 font-display text-[clamp(28px,3.4vw,42px)] font-light leading-[1.08] tracking-[-.02em] text-[#0C355E]"
              >
                Estimate <em className="text-[#1B6BB5]">your supply.</em>
              </h2>
              <p className="mt-2.5 max-w-[52ch] text-[14.5px] leading-relaxed text-[#475569]">
                Pick your setting, headcount, and delivery cadence to get a balanced Kabudho
                Springs pack mix with transparent KSh pricing.
              </p>

              {/* Setting toggle */}
              <div className="mt-6">
                <p className="font-mono text-[10.5px] uppercase tracking-[.12em] text-[#0C355E]">
                  1. Setting
                </p>
                <div className="mt-2 grid grid-cols-1 gap-2 min-[480px]:grid-cols-3" role="group" aria-label="Select setting">
                  {(
                    [
                      { id: "home", label: "Home / Family" },
                      { id: "office", label: "Nairobi Office" },
                      { id: "event", label: "Conference / Event" },
                    ] as const
                  ).map((s) => {
                    const active = calcSetting === s.id;
                    return (
                      <button
                        key={s.id}
                        type="button"
                        data-calc-setting={s.id}
                        aria-pressed={active}
                        onClick={() => {
                          setCalcSetting(s.id);
                          if (s.id === "home" && calcPeople > 12) setCalcPeople(4);
                          if (s.id === "office" && calcPeople < 6) setCalcPeople(12);
                          if (s.id === "event" && calcPeople < 15) setCalcPeople(40);
                        }}
                        className={
                          "min-h-[44px] border px-3.5 py-2 text-[13.5px] font-medium transition-colors " +
                          (active
                            ? "border-[#0C355E] bg-[#0C355E] text-white"
                            : "border-[#DCE6F0] bg-white text-[#0C355E] hover:border-[#1B6BB5]")
                        }
                      >
                        {s.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* People slider + quick preset pills */}
              <div className="mt-6">
                <div className="flex items-baseline justify-between gap-3">
                  <label htmlFor="calc-people" className="font-mono text-[10.5px] uppercase tracking-[.12em] text-[#0C355E]">
                    2. {calcSetting === "event" ? "Number of Guests" : "Number of People"}
                  </label>
                  <span data-calc-people-val className="font-display text-[24px] leading-none text-[#0C355E]">
                    {calcPeople}{" "}
                    <span className="font-sans text-[12.5px] text-[#64748B]">
                      {calcSetting === "event" ? "guests" : "people"}
                    </span>
                  </span>
                </div>

                <div className="mt-3">
                  <input
                    id="calc-people"
                    data-calc-slider
                    type="range"
                    min={2}
                    max={50}
                    step={1}
                    value={calcPeople}
                    onChange={(e) => setCalcPeople(Number(e.target.value))}
                    className="water-range"
                  />
                  <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-[10.5px] text-[#64748B]">Quick presets:</span>
                    <div className="flex flex-wrap gap-1.5">
                      {[4, 10, 12, 25, 40, 50].map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          data-calc-preset={preset}
                          onClick={() => setCalcPeople(preset)}
                          className={
                            "min-h-[36px] min-w-[40px] border px-2.5 text-[12.5px] font-mono transition-colors " +
                            (calcPeople === preset
                              ? "border-[#1B6BB5] bg-[#0C355E] text-white"
                              : "border-[#DCE6F0] bg-white text-[#0C355E] hover:border-[#1B6BB5]")
                          }
                        >
                          {preset}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Delivery cadence */}
              <div className="mt-6">
                <p className="font-mono text-[10.5px] uppercase tracking-[.12em] text-[#0C355E]">
                  3. Delivery Cadence
                </p>
                {calcSetting === "event" ? (
                  <p className="mt-2 inline-flex min-h-[40px] items-center border border-[#DCE6F0] bg-white px-3.5 font-mono text-[11.5px] uppercase tracking-[.1em] text-[#1B6BB5]">
                    Single Event Dispatch · Chilled on Request
                  </p>
                ) : (
                  <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label="Select delivery cadence">
                    {(
                      [
                        { id: "weekly", label: "Weekly Delivery" },
                        { id: "biweekly", label: "Bi-weekly Delivery" },
                      ] as const
                    ).map((c) => {
                      const active = calcCadence === c.id;
                      return (
                        <button
                          key={c.id}
                          type="button"
                          data-calc-cadence={c.id}
                          aria-pressed={active}
                          onClick={() => setCalcCadence(c.id)}
                          className={
                            "min-h-[44px] border px-4 py-2 text-[13.5px] font-medium transition-colors " +
                            (active
                              ? "border-[#0C355E] bg-[#0C355E] text-white"
                              : "border-[#DCE6F0] bg-white text-[#0C355E] hover:border-[#1B6BB5]")
                          }
                        >
                          {c.label}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* Right: Live Recommendation Card */}
            <div className="min-[961px]:col-span-5">
              <div
                data-calc-card
                className="border border-[#0C355E]/20 bg-white p-6 shadow-[0_20px_44px_-28px_rgba(9,43,77,0.25)]"
              >
                <div className="flex items-baseline justify-between gap-3 border-b border-[#DCE6F0] pb-3.5">
                  <div>
                    <p className="font-mono text-[10px] uppercase tracking-[.13em] text-[#1B6BB5]">
                      Recommended Pack Mix
                    </p>
                    <h3 className="mt-1 font-display text-[22px] font-normal text-[#0C355E]">
                      {calcRecommendation.settingLabel}
                    </h3>
                  </div>
                  <span className="font-mono text-[11px] uppercase tracking-[.08em] text-[#475569]">
                    {calcRecommendation.cadenceLabel}
                  </span>
                </div>

                <ul className="divide-y divide-[#DCE6F0]">
                  {calcRecommendation.lines.map((line) => (
                    <li
                      key={line.productId}
                      className="flex items-baseline justify-between gap-4 py-3.5"
                    >
                      <div>
                        <p className="text-[14.5px] font-medium text-[#0C355E]">
                          {line.quantity} × {line.name}
                        </p>
                        <p className="text-[12.5px] text-[#64748B]">{line.optionLabel}</p>
                      </div>
                      <span className="shrink-0 font-mono text-[13.5px] font-medium text-[#0C355E]">
                        {formatPrice(line.unitPrice * line.quantity)}
                      </span>
                    </li>
                  ))}
                </ul>

                <div className="mt-2 border-t border-[#0C355E]/15 bg-[#F4F8FC] p-4">
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="font-mono text-[10.5px] uppercase tracking-[.12em] text-[#475569]">
                      Estimated Total ({calcRecommendation.totalLitres} L)
                    </span>
                    <span
                      data-calc-total
                      className="shrink-0 whitespace-nowrap font-display text-[26px] font-normal leading-none text-[#0C355E]"
                    >
                      {formatPrice(calcRecommendation.total)}
                    </span>
                  </div>
                  <p className="mt-1.5 text-right font-mono text-[11.5px] text-[#1B6BB5]">
                    ~{formatPrice(calcRecommendation.perPerson)} per{" "}
                    {calcSetting === "event" ? "guest" : "person"}
                  </p>
                </div>

                <div className="mt-4 flex flex-col gap-2.5">
                  <button
                    type="button"
                    data-calc-add
                    onClick={addRecommendedMix}
                    className={
                      "inline-flex min-h-[44px] w-full items-center justify-center px-5 text-[14px] font-medium text-white transition-colors " +
                      (calcAdded ? "bg-[#1B6BB5]" : "bg-[#0C355E] hover:bg-[#1B6BB5]")
                    }
                  >
                    {calcAdded ? "Added to Order ✓" : "Add Recommended Mix to Order"}
                  </button>
                  <a
                    href={waLink(calcRecommendation.waText)}
                    target="_blank"
                    rel="noopener noreferrer"
                    data-calc-wa
                    className="inline-flex min-h-[42px] w-full items-center justify-center border border-[#0C355E] bg-white px-4 text-[13.5px] font-medium text-[#0C355E] no-underline transition-colors hover:bg-[#F4F8FC]"
                  >
                    Send Estimate on WhatsApp →
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ==================== 3. EDITORIAL LIFESTYLE BAND ("BUILT FOR EVERY SETTING") ==================== */}
      <section
        id="rituals"
        aria-labelledby="water-rituals-title"
        className="border-b border-[#DCE6F0] bg-white py-[clamp(48px,6vw,84px)]"
      >
        <div className="mx-auto max-w-[1360px] px-6 min-[961px]:px-14">
          <div className="water-reveal grid items-center gap-8 min-[961px]:grid-cols-12 min-[961px]:gap-12">
            {/* Editorial pour photograph */}
            <div className="min-[961px]:col-span-6">
              <div className="relative aspect-[16/10] w-full overflow-hidden border border-[#DCE6F0] bg-white">
                <Image
                  src="/water/spring-glass-pour.webp"
                  alt="Pure Kabudho Springs water pouring into a clear glass on sunlit limestone"
                  fill
                  sizes="(max-width: 960px) 92vw, 46vw"
                  className="object-cover transition-transform duration-700 ease-[cubic-bezier(.22,1,.36,1)] hover:scale-[1.03]"
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#092B4D]/75 via-[#092B4D]/20 to-transparent px-4 py-3">
                  <p className="font-mono text-[10px] uppercase tracking-[.14em] text-white/90">
                    Everyday Rituals · Crisp Highland Clarity
                  </p>
                </div>
              </div>
            </div>

            {/* Clean 4-row clickable typographic index */}
            <div className="min-[961px]:col-span-6">
              <p className="font-mono text-[11px] uppercase tracking-[.14em] text-[#1B6BB5]">
                Everyday Hydration
              </p>
              <h2
                id="water-rituals-title"
                className="mt-1.5 font-display text-[clamp(28px,3.4vw,42px)] font-light leading-[1.08] tracking-[-.02em] text-[#0C355E]"
              >
                Built for <em className="text-[#1B6BB5]">every setting.</em>
              </h2>

              <ul className="mt-5 divide-y divide-[#DCE6F0] border-y border-[#DCE6F0]">
                {RITUALS.map((r) => (
                  <li key={r.num}>
                    <button
                      type="button"
                      onClick={() => handleRitualClick(r)}
                      className="group flex w-full items-start justify-between gap-4 py-3.5 text-left transition-colors hover:bg-white/70"
                    >
                      <div className="flex items-baseline gap-3.5">
                        <span className="font-mono text-[11px] text-[#1B6BB5]">{r.num}</span>
                        <div>
                          <p className="text-[15px] font-medium text-[#0C355E] group-hover:text-[#1B6BB5]">
                            {r.setting}{" "}
                            <span className="font-normal text-[#64748B]">— {r.format}</span>
                          </p>
                          <p className="mt-0.5 text-[13.5px] text-[#475569]">{r.detail}</p>
                        </div>
                      </div>
                      <span
                        aria-hidden="true"
                        className="mt-1 shrink-0 font-mono text-[13px] text-[#1B6BB5] transition-transform duration-200 group-hover:translate-x-1"
                      >
                        →
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* ==================== 4. FULL-BLEED DEEP BRAND-BLUE QUALITY & PROVENANCE ==================== */}
      <section
        id="quality"
        aria-labelledby="water-quality-title"
        className="relative overflow-hidden bg-[#092B4D] py-[clamp(52px,6.5vw,92px)] text-white"
      >
        {/* Full-bleed editorial highland spring backdrop */}
        <div className="pointer-events-none absolute inset-x-0 top-0 h-[420px] overflow-hidden">
          <Image
            src="/water/highland-spring-editorial.webp"
            alt=""
            fill
            sizes="100vw"
            className="object-cover object-center opacity-35"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#092B4D]/70 via-[#092B4D]/82 to-[#092B4D]" />
        </div>

        <div className="relative z-10 mx-auto max-w-[1360px] px-6 min-[961px]:px-14">
          {/* Editorial Provenance Header Spread */}
          <div className="water-reveal grid items-end gap-8 border-b border-white/15 pb-8 min-[961px]:grid-cols-12">
            <div className="min-[961px]:col-span-7">
              <p className="font-mono text-[11px] uppercase tracking-[.15em] text-[#93C5FD]">
                Quality Assurance &amp; Provenance · Drink the Calm
              </p>
              <h2
                id="water-quality-title"
                className="mt-2 font-display text-[clamp(30px,3.8vw,48px)] font-light leading-[1.06] tracking-[-.02em] text-white"
              >
                Purity verified <em className="text-[#93C5FD]">at every stage.</em>
              </h2>
              <p className="mt-3.5 max-w-[56ch] text-[15.5px] leading-relaxed text-white/80">
                Every Kabudho Springs bottle follows a closed, hygienic bottling line aligned with
                Kenya Bureau of Standards (KEBS) drinking-water guidelines — preserving crisp
                highland mineral balance without chemical aftertaste.
              </p>
            </div>

            <div className="min-[961px]:col-span-5">
              <div className="relative aspect-[16/9] w-full overflow-hidden border border-white/20">
                <Image
                  src="/water/highland-spring-editorial.webp"
                  alt="Crystal-clear Kenyan highland spring water flowing over volcanic stone"
                  fill
                  sizes="(max-width: 960px) 92vw, 38vw"
                  className="object-cover"
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#092B4D]/85 via-[#092B4D]/35 to-transparent px-4 py-3">
                  <p className="font-mono text-[10px] uppercase tracking-[.14em] text-[#93C5FD]">
                    Natural Volcanic Filtration · Kenyan Highlands
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* 4-Stage Purification + High-Contrast Typical Mineral Profile Ledger */}
          <div className="mt-8 grid gap-8 min-[961px]:grid-cols-12 min-[961px]:gap-10">
            <div className="flex flex-col justify-between gap-5 min-[961px]:col-span-7">
              <ol className="grid gap-4 min-[641px]:grid-cols-2">
                {QUALITY_STEPS.map((step, i) => (
                  <li
                    key={step.num}
                    className={`water-reveal water-stagger-${i + 1} border border-white/15 bg-white/[0.06] p-5 backdrop-blur-[2px]`}
                  >
                    <p className="font-mono text-[11px] font-medium tracking-[.14em] text-[#93C5FD]">
                      {step.num}
                    </p>
                    <h3 className="mt-2 font-display text-[19px] font-normal text-white">
                      {step.title}
                    </h3>
                    <p className="mt-1.5 text-[14px] leading-relaxed text-white/78">
                      {step.text}
                    </p>
                  </li>
                ))}
              </ol>

              {/* Returnable 18 L Sustainability Strip */}
              <div className="water-reveal relative overflow-hidden border border-white/18 bg-[#0C355E] p-5">
                <Image
                  src="/water/water-caustics-surface.webp"
                  alt=""
                  fill
                  sizes="(max-width: 960px) 92vw, 55vw"
                  className="pointer-events-none object-cover opacity-12"
                />
                <div className="relative z-10">
                  <p className="font-mono text-[10.5px] uppercase tracking-[.13em] text-[#93C5FD]">
                    Returnable 18 L Program · Lower Plastic Footprint
                  </p>
                  <p className="mt-1 max-w-[58ch] text-[14px] leading-relaxed text-white/85">
                    Our 18 L dispenser bottles are multi-trip returnables — hot-washed,
                    ozone-rinsed, and resealed with fresh tamper-evident caps across Nairobi
                    offices and homes.
                  </p>
                </div>
              </div>
            </div>

            {/* High-Contrast Crisp White Typical Mineral Profile Card */}
            <div className="water-reveal min-[961px]:col-span-5">
              <div className="border border-[#DCE6F0] bg-white p-6 text-[#0F172A] shadow-[0_24px_50px_-28px_rgba(0,0,0,0.45)]">
                <div className="flex items-baseline justify-between gap-3 border-b border-[#DCE6F0] pb-3.5">
                  <div>
                    <p className="font-mono text-[10.5px] uppercase tracking-[.12em] text-[#1B6BB5]">
                      Spring Analysis
                    </p>
                    <h3 className="mt-1 font-display text-[22px] font-normal text-[#0C355E]">
                      Typical Mineral Profile
                    </h3>
                  </div>
                  <span className="font-mono text-[11px] text-[#64748B]">mg / L</span>
                </div>

                <dl className="divide-y divide-[#DCE6F0]">
                  {MINERAL_PROFILE.map((m) => (
                    <div key={m.parameter} className="flex items-baseline justify-between gap-4 py-3">
                      <div>
                        <dt className="text-[14px] font-medium text-[#0F172A]">{m.parameter}</dt>
                        <dd className="text-[12.5px] text-[#64748B]">{m.note}</dd>
                      </div>
                      <dd className="shrink-0 font-mono text-[13.5px] font-medium text-[#0C355E]">
                        {m.value}
                      </dd>
                    </div>
                  ))}
                </dl>

                <p className="mt-3 border-t border-[#DCE6F0] pt-3 text-[12px] leading-relaxed text-[#64748B]">
                  Typical highland spring analysis; routine batch lab checks verify clarity,
                  balanced pH, and KEBS-aligned microbiological safety prior to dispatch.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ==================== 5. DISTRIBUTION & WHOLESALE ==================== */}
      <section
        id="distribution"
        aria-labelledby="water-dist-title"
        className="border-b border-[#DCE6F0] bg-white py-[clamp(48px,6vw,88px)]"
      >
        <div className="mx-auto max-w-[1360px] px-6 min-[961px]:px-14">
          <div className="water-reveal grid gap-10 min-[961px]:grid-cols-12 min-[961px]:gap-12">
            {/* Left: Wholesale & Stockist Tiers */}
            <div className="min-[961px]:col-span-6">
              <p className="font-mono text-[11px] uppercase tracking-[.14em] text-[#1B6BB5]">
                Distribution &amp; Wholesale
              </p>
              <h2
                id="water-dist-title"
                className="mt-2 font-display text-[clamp(30px,3.6vw,46px)] font-light leading-[1.06] tracking-[-.02em] text-[#0C355E]"
              >
                Stock Kabudho <em className="text-[#1B6BB5]">in your outlet.</em>
              </h2>
              <p className="mt-3.5 max-w-[50ch] text-[15.5px] leading-relaxed text-[#475569]">
                We supply supermarkets, neighborhood kiosks, corporate offices, hotels, and regional
                stockists with consistent Nairobi &amp; Kiambu route delivery plus dedicated bulk
                dispatches.
              </p>

              <div className="mt-7 grid gap-4">
                {WHOLESALE_TIERS.map((tier, idx) => (
                  <div
                    key={tier.code}
                    className={`water-reveal water-stagger-${idx + 1} border border-[#DCE6F0] bg-[#F4F8FC] p-4.5`}
                  >
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <p className="font-mono text-[10.5px] uppercase tracking-[.12em] text-[#1B6BB5]">
                        {tier.code}
                      </p>
                      <span className="font-mono text-[11px] text-[#0C355E]">{tier.meta}</span>
                    </div>
                    <h3 className="mt-1 font-display text-[19px] font-normal text-[#0C355E]">
                      {tier.title}
                    </h3>
                    <p className="mt-1 text-[14px] leading-relaxed text-[#475569]">
                      {tier.detail}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Right: Become a Distributor Interactive Form */}
            <div className="min-[961px]:col-span-6">
              <form
                onSubmit={handleDistributorSubmit}
                noValidate
                data-distributor-form
                className="border border-[#DCE6F0] bg-[#F4F8FC] p-[clamp(22px,3vw,34px)]"
              >
                <p className="font-mono text-[11px] uppercase tracking-[.14em] text-[#1B6BB5]">
                  Trade Application
                </p>
                <h3 className="mt-1.5 font-display text-[26px] font-normal text-[#0C355E]">
                  Become a Distributor
                </h3>
                <p className="mt-1.5 text-[14px] text-[#475569]">
                  Share your outlet details below to open a pre-filled WhatsApp wholesale enquiry
                  directly with our dispatch team.
                </p>

                <div className="mt-5 grid gap-4 min-[561px]:grid-cols-2">
                  <div>
                    <label htmlFor="d-business" className="mb-1.5 block font-mono text-[10.5px] uppercase tracking-[.1em] text-[#0C355E]">
                      Business / Outlet Name *
                    </label>
                    <input
                      id="d-business"
                      type="text"
                      value={dist.business}
                      onChange={(e) => setDist((d) => ({ ...d, business: e.target.value }))}
                      placeholder="e.g. Westlands Mart"
                      className="w-full border border-[#DCE6F0] bg-white px-3.5 py-2.5 text-[14.5px] text-[#0F172A] outline-none focus:border-[#1B6BB5]"
                    />
                  </div>
                  <div>
                    <label htmlFor="d-contact" className="mb-1.5 block font-mono text-[10.5px] uppercase tracking-[.1em] text-[#0C355E]">
                      Contact Person *
                    </label>
                    <input
                      id="d-contact"
                      type="text"
                      value={dist.contact}
                      onChange={(e) => setDist((d) => ({ ...d, contact: e.target.value }))}
                      placeholder="Your full name"
                      className="w-full border border-[#DCE6F0] bg-white px-3.5 py-2.5 text-[14.5px] text-[#0F172A] outline-none focus:border-[#1B6BB5]"
                    />
                  </div>
                </div>

                <div className="mt-4 grid gap-4 min-[561px]:grid-cols-2">
                  <div>
                    <label htmlFor="d-phone" className="mb-1.5 block font-mono text-[10.5px] uppercase tracking-[.1em] text-[#0C355E]">
                      Phone / WhatsApp *
                    </label>
                    <input
                      id="d-phone"
                      type="tel"
                      value={dist.phone}
                      onChange={(e) => setDist((d) => ({ ...d, phone: e.target.value }))}
                      placeholder="+254 7XX XXX XXX"
                      className="w-full border border-[#DCE6F0] bg-white px-3.5 py-2.5 text-[14.5px] text-[#0F172A] outline-none focus:border-[#1B6BB5]"
                    />
                  </div>
                  <div>
                    <label htmlFor="d-area" className="mb-1.5 block font-mono text-[10.5px] uppercase tracking-[.1em] text-[#0C355E]">
                      Location / Area
                    </label>
                    <input
                      id="d-area"
                      type="text"
                      value={dist.area}
                      onChange={(e) => setDist((d) => ({ ...d, area: e.target.value }))}
                      placeholder="e.g. Kilimani, Ruaka, CBD"
                      className="w-full border border-[#DCE6F0] bg-white px-3.5 py-2.5 text-[14.5px] text-[#0F172A] outline-none focus:border-[#1B6BB5]"
                    />
                  </div>
                </div>

                <div className="mt-4 grid gap-4 min-[561px]:grid-cols-2">
                  <div>
                    <label htmlFor="d-type" className="mb-1.5 block font-mono text-[10.5px] uppercase tracking-[.1em] text-[#0C355E]">
                      Business Type
                    </label>
                    <select
                      id="d-type"
                      value={dist.type}
                      onChange={(e) => setDist((d) => ({ ...d, type: e.target.value }))}
                      className="w-full border border-[#DCE6F0] bg-white px-3.5 py-2.5 text-[14.5px] text-[#0F172A] outline-none focus:border-[#1B6BB5]"
                    >
                      <option>Supermarket / Retail Shop</option>
                      <option>Office / Institution</option>
                      <option>Hotel / Restaurant / Café</option>
                      <option>Event Planner / Catering</option>
                      <option>Regional Distributor / Stockist</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="d-volume" className="mb-1.5 block font-mono text-[10.5px] uppercase tracking-[.1em] text-[#0C355E]">
                      Est. Monthly Volume
                    </label>
                    <select
                      id="d-volume"
                      value={dist.volume}
                      onChange={(e) => setDist((d) => ({ ...d, volume: e.target.value }))}
                      className="w-full border border-[#DCE6F0] bg-white px-3.5 py-2.5 text-[14.5px] text-[#0F172A] outline-none focus:border-[#1B6BB5]"
                    >
                      <option>10–20 cases / month</option>
                      <option>20–50 cases / month</option>
                      <option>50–150 cases / month</option>
                      <option>150+ cases or bulk dispenser plan</option>
                    </select>
                  </div>
                </div>

                <div className="mt-4">
                  <label htmlFor="d-formats" className="mb-1.5 block font-mono text-[10.5px] uppercase tracking-[.1em] text-[#0C355E]">
                    Formats Needed
                  </label>
                  <select
                    id="d-formats"
                    value={dist.formats}
                    onChange={(e) => setDist((d) => ({ ...d, formats: e.target.value }))}
                    className="w-full border border-[#DCE6F0] bg-white px-3.5 py-2.5 text-[14.5px] text-[#0F172A] outline-none focus:border-[#1B6BB5]"
                  >
                    <option>500 ml Cases + 5 L Bottles</option>
                    <option>All Formats (500 ml, 5 L &amp; 18 L)</option>
                    <option>18 L Office Dispenser Refills Only</option>
                    <option>500 ml Cases Only (Classic &amp; Sports)</option>
                  </select>
                </div>

                {distErr && (
                  <p role="alert" className="mt-3 text-[13.5px] text-[#b3261e]">
                    {distErr}
                  </p>
                )}

                <div className="mt-5 flex flex-wrap items-center gap-3">
                  <button
                    type="submit"
                    data-distributor-whatsapp
                    className="inline-flex h-11 flex-1 items-center justify-center bg-[#0C355E] px-5 text-[14px] font-medium text-white transition-colors hover:bg-[#1B6BB5]"
                  >
                    Send via WhatsApp →
                  </button>
                  <a
                    href={distributorMailto}
                    data-distributor-email
                    className="inline-flex h-11 items-center justify-center border border-[#0C355E] bg-white px-4 text-[13.5px] font-medium text-[#0C355E] no-underline transition-colors hover:bg-[#EBF2F8]"
                  >
                    Email
                  </a>
                  <button
                    type="button"
                    onClick={copyDistributorText}
                    className="inline-flex h-11 items-center justify-center border border-[#DCE6F0] bg-white px-4 text-[13px] font-medium text-[#475569] transition-colors hover:border-[#1B6BB5] hover:text-[#0C355E]"
                  >
                    {distCopied ? "Copied!" : "Copy"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      </section>

      {/* ==================== 6. LIVE QUICK ORDER FORM ==================== */}
      <section
        id="water-order"
        aria-labelledby="water-order-title"
        className="bg-[#F4F8FC] py-[clamp(48px,6vw,88px)] pb-24"
      >
        <div className="mx-auto max-w-[1360px] px-6 min-[961px]:px-14">
          <div className="grid gap-10 min-[1001px]:grid-cols-12">
            <div className="min-[1001px]:col-span-4">
              <p className="font-mono text-[11px] uppercase tracking-[.14em] text-[#1B6BB5]">
                Direct Delivery Order
              </p>
              <h2
                id="water-order-title"
                className="mt-2 font-display text-[clamp(30px,3.6vw,44px)] font-light leading-[1.06] tracking-[-.02em] text-[#0C355E]"
              >
                Order <em className="text-[#1B6BB5]">Kabudho Springs.</em>
              </h2>
              <p className="mt-3.5 max-w-[38ch] text-[15px] leading-relaxed text-[#475569]">
                Pick your bottle size, quantity, and delivery area. You&rsquo;ll get an instant
                Order ID to track delivery under My Orders — pay via M-Pesa or cash on delivery.
              </p>

              <div className="mt-7 flex flex-col gap-2.5 border-t border-[#DCE6F0] pt-5 text-[14.5px]">
                <a
                  href={waLink("Hi Kabudho Springs, I'd like to order spring water.")}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-max border-b border-[#0C355E] pb-0.5 font-medium text-[#0C355E] no-underline hover:border-[#1B6BB5] hover:text-[#1B6BB5]"
                >
                  Order via WhatsApp instead →
                </a>
                <Link
                  href="/orders"
                  className="w-max text-[#475569] no-underline hover:text-[#0C355E]"
                >
                  Track my orders
                </Link>
                <Link
                  href="/"
                  className="w-max text-[#475569] no-underline hover:text-[#0C355E]"
                >
                  ← Return to {site.name}
                </Link>
              </div>
            </div>

            <div className="min-[1001px]:col-span-8">
              <OrderForm variant="water" defaultCategory="water" />
            </div>
          </div>
        </div>
      </section>

      {/* ==================== STICKY MULTI-PACK ORDER SUMMARY BAR ==================== */}
      {basket.length > 0 && (
        <div
          data-basket-bar
          role="region"
          aria-label="Multi-pack order summary"
          className="fixed bottom-4 left-1/2 z-[42] flex w-[min(92vw,640px)] -translate-x-1/2 flex-wrap items-center justify-between gap-3 border border-[#0C355E]/20 bg-white/98 px-4 py-3 text-[#0F172A] shadow-[0_18px_44px_-16px_rgba(9,43,77,0.4)] backdrop-blur-md"
        >
          <div className="min-w-0">
            <p className="font-mono text-[10px] uppercase tracking-[.12em] text-[#1B6BB5]">
              {basketCount} {basketCount === 1 ? "pack" : "packs"} in order
            </p>
            <p data-basket-total className="font-display text-[20px] leading-tight text-[#0C355E]">
              {formatPrice(basketTotal)}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              data-basket-checkout
              onClick={checkoutBasket}
              className="inline-flex h-9 items-center justify-center bg-[#0C355E] px-3.5 text-[13px] font-medium text-white transition-colors hover:bg-[#1B6BB5]"
            >
              Checkout Below →
            </button>
            <a
              href={waLink(`Hi Kabudho Springs, I'd like to place a ${basketSummaryText}`)}
              target="_blank"
              rel="noopener noreferrer"
              data-basket-whatsapp
              className="inline-flex h-9 items-center justify-center border border-[#0C355E] bg-white px-3 text-[12.5px] font-medium text-[#0C355E] no-underline transition-colors hover:bg-[#F4F8FC]"
            >
              WhatsApp
            </a>
            <button
              type="button"
              onClick={() => setBasket([])}
              aria-label="Clear order basket"
              className="grid h-9 w-8 place-items-center text-[16px] text-[#64748B] hover:text-[#0C355E]"
            >
              ×
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
