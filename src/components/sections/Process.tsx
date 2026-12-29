"use client";
import { useState } from "react";
import { site } from "@/config/site";
import { Section } from "@/components/ui/Section";
import { ButtonLink } from "@/components/ui/Button";
import Photo from "@/components/ui/Photo";

/** How it works / delivery: interactive oversized typography selector on deep espresso ground. */
export default function Process() {
  const p = site.process;
  const [active, setActive] = useState(0);
  const current = p.steps[active] ?? p.steps[0];

  return (
    <Section id={p.id} tone="dark" aria-labelledby="process-title">
      <div className="grid items-center gap-x-[var(--gap)] gap-y-12 min-[1001px]:grid-cols-12">
        <div className="flex flex-col min-[1001px]:col-span-7">
          <p id="process-title" className="mb-6 text-[14px] font-medium text-cream/70">
            {p.title} {p.titleEm}
          </p>
          <div className="flex flex-col items-start gap-1" role="tablist" aria-label="Farm to doorstep steps">
            {p.steps.map((s, i) => {
              const isSelected = i === active;
              return (
                <button
                  key={s.title}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setActive(i)}
                  className={
                    "text-left font-display text-[clamp(44px,6.4vw,88px)] font-[450] leading-[0.98] tracking-[-.03em] transition-colors duration-200 focus-visible:outline-accent " +
                    (isSelected ? "text-accent" : "text-cream/25 hover:text-cream/65")
                  }
                >
                  {s.title}
                </button>
              );
            })}
          </div>
          <div className="mt-8 max-w-[44ch] border-t border-line-cream pt-6">
            <p className="text-[18px] leading-relaxed text-cream/90">{current.text}</p>
            <p className="mt-3 text-[14px] font-medium text-accent">{site.contact.hours}</p>
            <div className="mt-6">
              <ButtonLink href="#order" size="lg">Order eggs</ButtonLink>
            </div>
          </div>
        </div>
        <Photo
          src={p.image.src}
          alt={p.image.alt}
          className="aspect-[4/5] bg-[#2a1c0e] min-[1001px]:col-span-5"
          sizes="(max-width: 1000px) 100vw, 40vw"
        />
      </div>
    </Section>
  );
}
