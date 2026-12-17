import { site } from "@/config/site";
import { Section, SectionHeading } from "@/components/ui/Section";

/** FAQ built on <details>: accessible and works without JavaScript. */
export default function Faq() {
  const f = site.faq;
  return (
    <Section id="faq" aria-labelledby="faq-title">
      <div className="grid gap-x-[var(--gap)] min-[1001px]:grid-cols-12">
        <div className="min-[1001px]:col-span-4">
          <SectionHeading id="faq-title" label={f.label} title={f.title} titleEm={f.titleEm} />
        </div>
        <div className="faq min-[1001px]:col-span-7 min-[1001px]:col-start-6">
          {f.items.map((it) => (
            <details key={it.q} className="group border-t border-line last:border-b">
              <summary className="flex items-center justify-between gap-6 py-5 font-display text-[clamp(20px,1.8vw,26px)] leading-snug tracking-[-.01em]">
                {it.q}
                <span className="faq__icon grid h-8 w-8 flex-none place-items-center rounded-full border border-line text-xl leading-none" aria-hidden="true">+</span>
              </summary>
              <p className="max-w-[60ch] pb-6 text-brown-soft">{it.a}</p>
            </details>
          ))}
        </div>
      </div>
    </Section>
  );
}
