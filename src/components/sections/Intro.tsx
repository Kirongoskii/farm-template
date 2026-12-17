import { site } from "@/config/site";
import { ButtonLink } from "@/components/ui/Button";
import Reveal from "@/components/ui/Reveal";

export default function Intro() {
  const i = site.intro;
  return (
    <section className="py-[clamp(72px,11vw,168px)]">
      <div className="wrap grid gap-x-[var(--gap)] min-[1001px]:grid-cols-12">
        <p className="label mb-[18px] pt-[.8em] min-[1001px]:col-span-3 min-[1001px]:mb-0">{i.label}</p>
        <Reveal className="min-[1001px]:col-span-8">
          <p className="font-display text-[clamp(26px,3.35vw,52px)] font-[370] leading-[1.18] tracking-[-.016em] [text-wrap:pretty]">{i.text}</p>
          <ButtonLink href={i.link.href} variant="link" className="mt-[clamp(24px,3vw,40px)] text-[15px]">{i.link.label}</ButtonLink>
        </Reveal>
      </div>
    </section>
  );
}
