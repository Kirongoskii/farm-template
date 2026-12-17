import type { ReactNode } from "react";

type Tone = "light" | "dark" | "accent";
const tones: Record<Tone, string> = {
  light: "bg-cream text-brown",
  dark: "bg-brown text-cream",
  accent: "bg-accent text-brown",
};

/** A page section with consistent spacing and colour tones. */
export function Section({ id, tone = "light", className = "", children, ...rest }: { id?: string; tone?: Tone; className?: string; children: ReactNode; "aria-label"?: string; "aria-labelledby"?: string }) {
  return (
    <section id={id} className={"relative py-[clamp(72px,10vw,150px)] " + tones[tone] + " " + className} {...rest}>
      <div className="wrap">{children}</div>
    </section>
  );
}

/** Eyebrow label + serif heading with an italic second half, the house style. */
export function SectionHeading({ label, title, titleEm, id, intro, light = false, className = "" }: { label: string; title: string; titleEm?: string; id?: string; intro?: string; light?: boolean; className?: string }) {
  return (
    <div className={"mb-[clamp(36px,5vw,64px)] max-w-3xl " + className}>
      <p className={"label mb-4 " + (light ? "text-cream/80" : "")}>{label}</p>
      <h2 className="h2" id={id}>
        {title} {titleEm && <em>{titleEm}</em>}
      </h2>
      {intro && <p className={"mt-5 max-w-[52ch] text-[16.5px] " + (light ? "text-cream/80" : "text-brown-soft")}>{intro}</p>}
    </div>
  );
}
