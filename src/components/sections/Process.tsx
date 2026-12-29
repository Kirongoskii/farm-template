"use client";
import { site } from "@/config/site";
import { Section } from "@/components/ui/Section";
import { ButtonLink } from "@/components/ui/Button";

/** How it works / delivery: oversized editorial numerals on warm cream with hairline rules. */
export default function Process() {
  const p = site.process;

  return (
    <Section id={p.id} tone="light" aria-labelledby="process-title">
      <div className="flex flex-col justify-between gap-6 border-b border-line pb-8 min-[900px]:flex-row min-[900px]:items-end">
        <div>
          <p className="mb-3 text-[13px] font-medium uppercase tracking-[0.14em] text-muted">
            Farm to gate
          </p>
          <h2
            id="process-title"
            className="font-display text-[clamp(38px,5.4vw,68px)] font-[450] leading-[0.98] tracking-[-.03em] text-ink"
          >
            {p.title} <em className="italic font-normal">{p.titleEm}</em>
          </h2>
        </div>
        <p className="max-w-[38ch] text-[15px] leading-relaxed text-muted">
          {site.contact.hours}
        </p>
      </div>

      <ol className="mt-10 grid gap-10 border-b border-line pb-12 min-[900px]:grid-cols-3 min-[900px]:gap-0 min-[900px]:divide-x min-[900px]:divide-line">
        {p.steps.map((s, i) => (
          <li
            key={s.title}
            className="flex flex-col justify-between min-[900px]:px-8 min-[900px]:first:pl-0 min-[900px]:last:pr-0"
          >
            <div>
              <span
                aria-hidden="true"
                className="block font-display text-[clamp(56px,7vw,96px)] font-[450] leading-[0.9] tracking-[-.04em] text-[#B86E00]"
              >
                0{i + 1}
              </span>
              <h3 className="mt-5 font-display text-[clamp(24px,2.4vw,32px)] font-[450] leading-[1.08] tracking-[-.02em] text-ink">
                {s.title}
              </h3>
              <p className="mt-3 text-[15px] leading-relaxed text-muted">
                {s.text}
              </p>
            </div>
          </li>
        ))}
      </ol>

      <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
        <p className="text-[14px] text-muted">
          Packed on delivery morning. Brown or white trays, same price.
        </p>
        <ButtonLink href="#order" size="lg">
          Order eggs
        </ButtonLink>
      </div>
    </Section>
  );
}
