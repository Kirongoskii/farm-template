"use client";
import Image from "next/image";
import Link from "next/link";
import { site, formatPrice } from "@/config/site";
import { Section } from "@/components/ui/Section";
import { useLiveStock } from "@/components/stock/LiveStockProvider";

/** Crisp blue-and-white Kabudho Springs teaser on the homepage linking to /water. */
export default function WaterSection() {
  const live = useLiveStock();
  if (!site.features.waterSection) return null;
  const waterItems = site.products.items.filter((p) => p.category === "water");

  return (
    <Section id="water" aria-labelledby="water-teaser-title" className="!py-[clamp(48px,6vw,88px)]">
      <div className="grid items-center gap-8 border border-[#DCE6F0] bg-[#F4F8FC] p-[clamp(24px,4vw,48px)] text-[#0F172A] min-[901px]:grid-cols-12">
        <div className="min-[901px]:col-span-7">
          <p className="font-mono text-[11px] uppercase tracking-[.14em] text-[#1B6BB5]">
            {site.water.label}
          </p>
          <h2
            id="water-teaser-title"
            className="mt-3 font-display text-[clamp(30px,3.6vw,48px)] font-light leading-[1.06] tracking-[-.02em] text-[#0C355E]"
          >
            {site.water.title} <em className="text-[#1B6BB5]">{site.water.titleEm}</em>
          </h2>
          <p className="mt-4 max-w-[48ch] text-[15.5px] leading-relaxed text-[#475569]">
            {site.water.intro}
          </p>

          <dl className="mt-6 flex flex-wrap gap-x-8 gap-y-3 border-y border-[#DCE6F0] py-4">
            {waterItems.map((item) => (
              <div key={item.id}>
                <dt className="font-mono text-[11px] uppercase tracking-[.1em] text-[#64748B]">
                  {item.name.replace("Kabudho Springs ", "").replace(" (Case of 12)", "")}
                </dt>
                <dd className="mt-0.5 font-display text-[19px] text-[#0C355E]">
                  {live.availableFor(item.id) ? formatPrice(live.priceFor(item.id, item.price)) : "Sold out"}
                </dd>
              </div>
            ))}
          </dl>

          <div className="mt-6 flex flex-wrap items-center gap-5">
            <Link
              href="/water"
              data-explore-water
              className="inline-flex h-11 items-center justify-center bg-[#0C355E] px-6 text-[14px] font-medium text-white no-underline transition-colors hover:bg-[#1B6BB5]"
            >
              Explore Kabudho Springs →
            </Link>
            <Link
              href="/water#distribution"
              className="border-b border-[#0C355E] pb-0.5 text-[14px] font-medium text-[#0C355E] no-underline hover:border-[#1B6BB5] hover:text-[#1B6BB5]"
            >
              Become a Distributor
            </Link>
          </div>
        </div>

        <Link
          href="/water"
          className="relative aspect-[4/5] w-full overflow-hidden border border-[#DCE6F0] bg-[#F2F3F5] min-[901px]:col-span-5"
        >
          <Image
            src="/water/kabudho-5l.webp"
            alt="Kabudho Springs 5 litre natural spring water bottle"
            fill
            sizes="(max-width: 900px) 92vw, 36vw"
            className="object-contain p-4 transition-transform duration-700 ease-[cubic-bezier(.22,1,.36,1)] hover:scale-[1.03]"
          />
        </Link>
      </div>
    </Section>
  );
}
