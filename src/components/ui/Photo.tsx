import Image from "next/image";
import Reveal from "./Reveal";

/** A rounded photo that fills its box (set the aspect ratio with className), with the clip reveal. */
export default function Photo({ src, alt, className = "", sizes = "(max-width: 760px) 100vw, 50vw", priority = false }: { src: string; alt: string; className?: string; sizes?: string; priority?: boolean }) {
  return (
    <Reveal as="figure" effect="reveal" className={"relative overflow-hidden rounded-md bg-[#d8c9ad] " + className}>
      <Image src={src} alt={alt} fill sizes={sizes} className="object-cover" priority={priority} />
    </Reveal>
  );
}
