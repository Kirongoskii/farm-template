import Image from "next/image";
import Link from "next/link";
import { site, formatPrice } from "@/config/site";
import { Section } from "@/components/ui/Section";

/** Restrained editorial Kabudho Springs callout on the homepage linking to /water. */
export default function WaterSection() {
  if (!site.features.waterSection) return null;
  const waterItems = site.products.items.filter((p) => p.category === "water");

  return (
    <Section id="water" aria-labelledby="water-teaser-title" className="!py-[clamp(48px,6vw,88px)]">
      <div className="grid items-center gap-8 border border-[#14181D]/12 bg-[#F8F7F4] p-[clamp(24px,4vw,48px)] text-[#14181D] min-[901px]:grid-cols-12">
        <div className="min-[901px]:col-span-7">
          <p className="font-mono text-[11px] uppercase tracking-[.14em] text-[#5A626B]">
            {site.water.label}
          </p>
          <h2
            id="water-teaser-title"
            className="mt-3 font-display text-[clamp(30px,3.6vw,48px)] font-light leading-[1.06] tracking-[-.02em] text-[#14181D]"
          >
            {site.water.title} <em className="text-[#163A63]">{site.water.titleEm}</em>
          </h2>
          <p className="mt-4 max-w-[48ch] text-[15.5px] leading-relaxed text-[#5A626B]">
            {site.water.intro}
          </p>

          <dl className="mt-6 flex flex-wrap gap-x-8 gap-y-3 border-y border-[#14181D]/10 py-4">
            {waterItems.map((item) => (
              <div key={item.id}>
                <dt className="font-mono text-[11px] uppercase tracking-[.1em] text-[#5A626B]">
                  {item.name.replace("Kabudho Springs ", "").replace(" (Case of 12)", "")}
                </dt>
                <dd className="mt-0.5 font-display text-[19px] text-[#14181D]">
                  {formatPrice(item.price)}
                </dd>
              </div>
            ))}
          </dl>

          <div className="mt-6 flex flex-wrap items-center gap-5">
            <Link
              href="/water"
              data-explore-water
              className="inline-flex h-11 items-center justify-center bg-[#14181D] px-6 text-[14px] font-medium text-[#F8F7F4] no-underline transition-colors hover:bg-[#163A63]"
            >
              Explore Kabudho Springs →
            </Link>
            <Link
              href="/water#water-order"
              className="border-b border-[#14181D] pb-0.5 text-[14px] font-medium text-[#14181D] no-underline hover:border-[#163A63] hover:text-[#163A63]"
            >
              Order water directly
            </Link>
          </div>
        </div>

        <Link
          href="/water"
          className="relative aspect-[4/5] w-full overflow-hidden bg-[#EFF2F4] min-[901px]:col-span-5"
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
