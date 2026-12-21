import Link from "next/link";
import { site, formatPrice } from "@/config/site";
import { Section } from "@/components/ui/Section";

/** Sleek Kabudho Springs Water callout on the homepage linking to the dedicated /water experience. */
export default function WaterSection() {
  if (!site.features.waterSection) return null;
  const waterItems = site.products.items.filter((p) => p.category === "water");

  return (
    <Section id="water" aria-labelledby="water-teaser-title" className="!py-[clamp(48px,6vw,88px)]">
      <div
        className="overflow-hidden rounded-3xl border border-[#1CA9BC]/25 p-[clamp(24px,4vw,52px)] text-[#0B2545] shadow-[0_24px_60px_-34px_rgba(11,37,69,0.22)]"
        style={{
          background:
            "linear-gradient(135deg, #F4FAFC 0%, #E6F4F8 52%, #D6EEF4 100%)",
        }}
      >
        <div className="grid items-center gap-8 min-[901px]:grid-cols-12">
          <div className="min-[901px]:col-span-6">
            <p className="label inline-flex items-center gap-2 text-[#0E7485]">
              <span className="inline-block h-2 w-2 rounded-full bg-[#1CA9BC]" aria-hidden="true" />
              {site.water.label}
            </p>
            <h2
              id="water-teaser-title"
              className="mt-3 font-display text-[clamp(30px,3.8vw,50px)] font-[380] leading-[1.04] tracking-[-.02em] text-[#0B2545]"
            >
              {site.water.title} <em className="text-[#103A6E]">{site.water.titleEm}</em>
            </h2>
            <p className="mt-4 max-w-[48ch] text-[15.5px] leading-relaxed text-[#0B2545]/75">
              {site.water.intro}
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Link
                href="/water"
                data-explore-water
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full bg-[#0B2545] px-6 text-[15px] font-semibold text-white no-underline transition-colors hover:bg-[#103A6E]"
              >
                Explore Kabudho Springs →
              </Link>
              <Link
                href="/water#water-order"
                className="inline-flex min-h-[48px] items-center justify-center rounded-full border border-[#0B2545]/20 bg-white/75 px-5 text-[14.5px] font-semibold text-[#0B2545] no-underline transition-colors hover:border-[#1CA9BC] hover:bg-white"
              >
                Order water
              </Link>
            </div>
          </div>

          <div className="grid gap-3 min-[561px]:grid-cols-3 min-[901px]:col-span-6">
            {waterItems.map((item) => (
              <Link
                key={item.id}
                href="/water"
                className="group flex flex-col justify-between rounded-2xl border border-white/90 bg-white/78 p-4 no-underline backdrop-blur-sm transition-all hover:border-[#1CA9BC] hover:bg-white hover:shadow-md"
              >
                <div>
                  <span className="inline-block rounded-full bg-[#E6F4F8] px-2.5 py-0.5 font-mono text-[11px] font-medium uppercase tracking-[.06em] text-[#103A6E]">
                    {item.unit}
                  </span>
                  <h3 className="mt-2.5 font-display text-[18px] leading-snug text-[#0B2545]">
                    {item.name.replace("Kabudho Springs ", "")}
                  </h3>
                </div>
                <p className="mt-4 font-mono text-[15px] font-semibold text-[#103A6E]">
                  {formatPrice(item.price)}
                </p>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </Section>
  );
}
