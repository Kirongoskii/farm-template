import { site } from "@/config/site";
import { Section } from "@/components/ui/Section";
import Photo from "@/components/ui/Photo";
import Reveal from "@/components/ui/Reveal";

/** The story section: photo + text, a row of big numbers, then a quote and a second photo. */
export default function About() {
  const a = site.about;
  return (
    <Section id={a.id} aria-labelledby="about-title">
      <div className="grid items-center gap-x-[var(--gap)] gap-y-9 min-[1001px]:grid-cols-12">
        <Photo src={a.image.src} alt={a.image.alt} className="aspect-[4/3] min-[1001px]:col-span-7" sizes="(max-width: 1000px) 100vw, 58vw" />
        <Reveal className="flex flex-col gap-5 min-[1001px]:col-span-4 min-[1001px]:col-start-9">
          <p className="label">{a.label}</p>
          <h2 className="h2" id="about-title">{a.title} <em>{a.titleEm}</em></h2>
          {a.paragraphs.map((t, i) => (
            <p key={i} className={i ? "text-brown-soft" : ""}>{t}</p>
          ))}
        </Reveal>
      </div>

      <dl className="my-[clamp(56px,8vw,120px)] grid grid-cols-2 gap-x-[var(--gap)] gap-y-9 min-[1001px]:grid-cols-4">
        {a.stats.map((s, i) => (
          <Reveal key={s.label} delay={i * 80} className="border-t-[1.5px] border-brown pt-[18px]">
            <dt className="font-display text-[56px] font-[350] leading-none tracking-[-.035em] min-[761px]:text-[clamp(52px,6.4vw,104px)]">{s.value}</dt>
            <dd className="mt-3.5 text-[15px] leading-snug text-brown-soft">
              <b className="mb-1.5 block font-mono text-xs font-medium uppercase tracking-[.09em] text-brown">{s.label}</b>
              {s.detail}
            </dd>
          </Reveal>
        ))}
      </dl>

      <div className="grid items-end gap-x-[var(--gap)] gap-y-8 min-[761px]:grid-cols-12">
        <Reveal as="figure" className="min-[761px]:col-span-7">
          <blockquote className="font-display text-[clamp(28px,3.4vw,52px)] font-[360] leading-[1.12] tracking-[-.02em] [text-wrap:balance]">“{a.quote.text}”</blockquote>
          <figcaption className="label mt-5 text-brown-soft">{a.quote.by}</figcaption>
        </Reveal>
        <Photo src={a.secondImage.src} alt={a.secondImage.alt} className="aspect-[5/4] min-[761px]:col-span-5" sizes="(max-width: 760px) 100vw, 40vw" />
      </div>
    </Section>
  );
}
