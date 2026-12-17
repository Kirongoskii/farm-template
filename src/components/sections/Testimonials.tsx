import { site } from "@/config/site";
import { Section, SectionHeading } from "@/components/ui/Section";
import Reveal from "@/components/ui/Reveal";

export default function Testimonials() {
  const t = site.testimonials;
  return (
    <Section id="reviews" tone="accent" aria-labelledby="reviews-title">
      <SectionHeading id="reviews-title" label={t.label} title={t.title} titleEm={t.titleEm} />
      <ul className="grid gap-[var(--gap)] min-[901px]:grid-cols-3">
        {t.items.map((r, i) => (
          <Reveal as="li" key={r.name} delay={i * 90}>
            <figure className="flex h-full flex-col justify-between gap-8 rounded-2xl bg-cream/55 p-7 shadow-[inset_0_1px_0_rgba(255,255,255,.7)]">
              <blockquote className="font-display text-[clamp(21px,1.9vw,27px)] leading-[1.25] tracking-[-.01em]">“{r.quote}”</blockquote>
              <figcaption>
                <b className="block font-semibold">{r.name}</b>
                {r.detail && <span className="label text-brown-soft">{r.detail}</span>}
              </figcaption>
            </figure>
          </Reveal>
        ))}
      </ul>
    </Section>
  );
}
