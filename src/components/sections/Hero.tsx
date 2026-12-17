import Image from "next/image";
import { site } from "@/config/site";
import { ButtonLink } from "@/components/ui/Button";
import HeroVideo from "./HeroVideo";
import HeroHenLoader from "./HeroHenLoader";

/** Full-height hero with a looping background video, optional 3D hen, headline, CTAs and three quick facts. */
export default function Hero() {
  const h = site.hero;
  return (
    <section id="top" className="hero relative grid min-h-svh grid-rows-[1fr_auto] overflow-hidden bg-[#2a2316] text-cream">
      <div className="hero__media absolute inset-0" aria-hidden="true">
        <Image src={h.poster} alt="" fill priority sizes="100vw" className="object-cover transition-[filter,transform] duration-700" />
        <HeroVideo src={h.video} />
      </div>
      <div className="hero__shade absolute inset-0" aria-hidden="true" />
      {site.features.hen3d && <HeroHenLoader />}
      <div className="wrap relative self-end pb-[clamp(28px,5vh,56px)] pt-[calc(var(--nav-h)+40px)]">
        <p className="label mb-5" data-hero-eyebrow>{h.eyebrow}</p>
        <h1 className="display max-w-[11.5ch] max-[760px]:max-w-none">{h.title}</h1>
        <div className="mt-[clamp(24px,3.4vw,40px)] flex flex-wrap items-center gap-7">
          <ButtonLink href={h.primary.href} size="lg">{h.primary.label}</ButtonLink>
          <ButtonLink href={h.secondary.href} variant="link-light" className="text-[15px]">{h.secondary.label}</ButtonLink>
        </div>
      </div>
      <dl className="wrap relative grid grid-cols-3 gap-2.5 border-t border-line-cream pb-[18px] pt-3.5 min-[761px]:gap-[var(--gap)] min-[761px]:pb-6 min-[761px]:pt-[18px]">
        {h.facts.map((f) => (
          <div key={f.label} className="flex flex-col gap-0.5">
            <dt className="font-mono text-[10px] font-medium uppercase leading-snug tracking-[.09em] opacity-80 min-[761px]:text-xs">{f.label}</dt>
            <dd className="font-display text-[15px] tracking-[-.01em] min-[761px]:text-[clamp(20px,2vw,28px)]">{f.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
