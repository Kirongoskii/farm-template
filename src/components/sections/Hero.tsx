import Image from "next/image";
import { site } from "@/config/site";
import { ButtonLink } from "@/components/ui/Button";
import HeroVideo from "./HeroVideo";

/** Full-height hero with looping pasture video, monumental headline, and single dominant CTA. */
export default function Hero() {
  const h = site.hero;
  return (
    <section id="top" className="hero relative grid min-h-svh grid-rows-[1fr_auto] overflow-hidden bg-[#1D1309] text-cream">
      <div className="hero__media absolute inset-0" aria-hidden="true">
        <Image src={h.poster} alt="" fill priority sizes="100vw" className="object-cover transition-[filter,transform] duration-700" />
        <HeroVideo src={h.video} />
      </div>
      <div
        className="hero__shade absolute inset-0"
        style={{
          background:
            "linear-gradient(180deg, rgba(20,12,5,0.48) 0%, rgba(20,12,5,0.34) 42%, rgba(20,12,5,0.86) 100%)",
        }}
        aria-hidden="true"
      />
      <div className="wrap relative self-end pb-[clamp(44px,8vh,88px)] pt-[calc(var(--nav-h)+48px)]">
        <p className="mb-4 text-[14px] font-medium tracking-[0.02em] text-accent" data-hero-eyebrow>
          {h.eyebrow.replace(" · ", " — ")}
        </p>
        <h1 className="font-display max-w-[11ch] text-[clamp(52px,8.4vw,124px)] font-[450] leading-[0.91] tracking-[-.032em] max-[760px]:max-w-none [text-shadow:0_6px_36px_rgba(15,8,2,.55)]">
          {h.title}
        </h1>
        <div className="mt-[clamp(28px,4vw,48px)] flex flex-wrap items-center gap-6">
          <ButtonLink href={h.primary.href} size="lg" className="!px-9 !py-4 !text-[16px] !font-semibold shadow-xl">
            {h.primary.label}
          </ButtonLink>
          <p className="text-[15px] text-cream/80">
            1,800 pasture hens · Delivered across Nairobi under 48 hours
          </p>
        </div>
      </div>
    </section>
  );
}
