import { site } from "@/config/site";
import { Section } from "@/components/ui/Section";
import Photo from "@/components/ui/Photo";
import Reveal from "@/components/ui/Reveal";

/** How it works / delivery: dark section with text, a photo and numbered steps. */
export default function Process() {
  const p = site.process;
  return (
    <Section id={p.id} tone="dark" aria-labelledby="process-title">
      <div className="grid items-center gap-x-[var(--gap)] gap-y-11 min-[1001px]:grid-cols-12">
        <Reveal className="flex flex-col gap-5 min-[1001px]:col-span-6">
          <p className="label">{p.label}</p>
          <h2 className="h2" id="process-title">{p.title} <em>{p.titleEm}</em></h2>
          <p className="max-w-[46ch] text-[16.5px] text-cream/80">{p.lede}</p>
          <p className="label text-accent">{site.contact.hours}</p>
        </Reveal>
        <Photo src={p.image.src} alt={p.image.alt} className="aspect-[3/2] bg-[#4a3720] min-[1001px]:col-span-5 min-[1001px]:col-start-8 min-[1001px]:aspect-[4/5]" sizes="(max-width: 1000px) 100vw, 40vw" />
      </div>
      <ol className="mt-[clamp(48px,6vw,92px)] grid gap-[34px] border-t border-line-cream pt-[clamp(28px,4vw,48px)] min-[761px]:grid-cols-3 min-[761px]:gap-[var(--gap)]">
        {p.steps.map((s, i) => (
          <Reveal as="li" key={s.title} delay={i * 110} className="flex gap-4 min-[761px]:flex-col min-[761px]:gap-5">
            <span className="relative z-[1] grid h-11 w-11 flex-none place-items-center rounded-full border-[1.5px] border-accent/75 bg-accent/10 font-mono text-[13px] font-medium tracking-[.06em] text-accent shadow-[0_0_0_7px_color-mix(in_srgb,var(--c-accent)_6%,transparent),0_0_24px_color-mix(in_srgb,var(--c-accent)_25%,transparent)] min-[761px]:h-[50px] min-[761px]:w-[50px]">
              {String(i + 1).padStart(2, "0")}
            </span>
            <div>
              <b className="mb-1 block font-display text-2xl font-[450] tracking-[-.01em]">{s.title}</b>
              <p className="max-w-[46ch] text-[15.5px] text-cream/80">{s.text}</p>
            </div>
          </Reveal>
        ))}
      </ol>
    </Section>
  );
}
