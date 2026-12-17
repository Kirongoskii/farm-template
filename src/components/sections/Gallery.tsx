import Image from "next/image";
import { site } from "@/config/site";
import { Section, SectionHeading } from "@/components/ui/Section";
import Reveal from "@/components/ui/Reveal";

/** Photo gallery: a mosaic on wide screens, a swipeable strip on phones. */
export default function Gallery() {
  const g = site.gallery;
  return (
    <Section id="gallery" aria-labelledby="gallery-title" className="!pt-0">
      <SectionHeading id="gallery-title" label={g.label} title={g.title} titleEm={g.titleEm} />
      <ul className="no-scrollbar -mx-[var(--pad)] flex snap-x snap-mandatory gap-3 overflow-x-auto px-[var(--pad)] min-[761px]:mx-0 min-[761px]:grid min-[761px]:grid-cols-6 min-[761px]:gap-[var(--gap)] min-[761px]:overflow-visible min-[761px]:px-0">
        {g.images.map((im, i) => (
          <Reveal
            as="li"
            effect="reveal"
            key={im.src + i}
            className={"relative w-[78vw] flex-none snap-start overflow-hidden rounded-md bg-[#d8c9ad] aspect-[4/5] min-[761px]:w-auto " + (i < 2 ? "min-[761px]:col-span-3 min-[761px]:aspect-[3/2]" : "min-[761px]:col-span-2 min-[761px]:aspect-[4/5]")}
          >
            <Image src={im.src} alt={im.alt} fill sizes="(max-width: 760px) 78vw, 50vw" className="object-cover" />
            {im.caption && (
              <span className="label absolute bottom-3 left-3 rounded-full bg-[rgba(27,17,6,.6)] px-3 py-1.5 text-[11px] text-cream backdrop-blur-sm">{im.caption}</span>
            )}
          </Reveal>
        ))}
      </ul>
    </Section>
  );
}
