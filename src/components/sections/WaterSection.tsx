import Link from "next/link";
import { site, formatPrice } from "@/config/site";
import { Section } from "@/components/ui/Section";

/** Deep-abyssal Kabudho Springs Water callout on the homepage linking to the dedicated /water experience. */
export default function WaterSection() {
  if (!site.features.waterSection) return null;
  const waterItems = site.products.items.filter((p) => p.category === "water");

  return (
    <Section id="water" aria-labelledby="water-teaser-title" className="!py-[clamp(48px,6vw,88px)]">
      <div
        className="relative overflow-hidden rounded-3xl border border-[#24B8CC]/25 p-[clamp(24px,4vw,52px)] text-white shadow-[0_32px_80px_-34px_rgba(4,19,34,0.65)]"
        style={{
          background:
            "radial-gradient(ellipse 80% 90% at 18% 20%, #0D3D5A 0%, #072138 52%, #041322 100%)",
        }}
      >
        <div className="relative z-10 grid items-center gap-8 min-[901px]:grid-cols-12">
          <div className="min-[901px]:col-span-6">
            <p className="label inline-flex items-center gap-2 text-[#67E8F9]">
              <span className="inline-block h-2 w-2 rounded-full bg-[#24B8CC]" aria-hidden="true" />
              {site.water.label}
            </p>
            <h2
              id="water-teaser-title"
              className="mt-3 font-display text-[clamp(30px,3.8vw,50px)] font-[380] leading-[1.04] tracking-[-.02em] text-white"
            >
              {site.water.title} <em className="text-[#A5F3FC]">{site.water.titleEm}</em>
            </h2>
            <p className="mt-4 max-w-[48ch] text-[15.5px] leading-relaxed text-[#D8EEF5]/80">
              {site.water.intro}
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Link
                href="/water"
                data-explore-water
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full bg-[#24B8CC] px-6 text-[15px] font-semibold text-[#041322] no-underline transition-colors hover:bg-[#67E8F9]"
              >
                Explore Kabudho Springs →
              </Link>
              <Link
                href="/water#water-order"
                className="inline-flex min-h-[48px] items-center justify-center rounded-full border border-white/20 bg-white/10 px-5 text-[14.5px] font-semibold text-white no-underline backdrop-blur-sm transition-colors hover:border-[#67E8F9] hover:bg-white/15"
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
                className="group flex flex-col justify-between rounded-2xl border border-white/12 bg-white/[0.06] p-4 no-underline backdrop-blur-md transition-all hover:border-[#24B8CC]/70 hover:bg-white/[0.11]"
              >
                <div>
                  <span className="inline-block rounded-full bg-[#24B8CC]/20 px-2.5 py-0.5 font-mono text-[11px] font-medium uppercase tracking-[.06em] text-[#A5F3FC]">
                    {item.unit}
                  </span>
                  <h3 className="mt-2.5 font-display text-[18px] leading-snug text-white">
                    {item.name.replace("Kabudho Springs ", "")}
                  </h3>
                </div>
                <p className="mt-4 font-mono text-[15px] font-semibold text-[#67E8F9]">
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
