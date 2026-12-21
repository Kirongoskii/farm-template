"use client";
import { useState, type PointerEvent } from "react";
import Image from "next/image";

export type BottleKey = "500ml-classic" | "500ml-sports" | "5l" | "18l";

const BOTTLES: Record<BottleKey, { src: string; alt: string; caption: string }> = {
  "500ml-classic": {
    src: "/water/kabudho-500ml-classic.webp",
    alt: "Kabudho Springs 500 ml natural spring water bottle with classic cap",
    caption: "500 ml · Classic cap",
  },
  "500ml-sports": {
    src: "/water/kabudho-500ml-sports.webp",
    alt: "Kabudho Springs 500 ml natural spring water bottle with sports flip-top cap",
    caption: "500 ml · Sports cap",
  },
  "5l": {
    src: "/water/kabudho-5l.webp",
    alt: "Kabudho Springs 5 litre natural spring water bottle with carry handle",
    caption: "5 L · Moulded carry handle",
  },
  "18l": {
    src: "/water/kabudho-18l.webp",
    alt: "Kabudho Springs 18 litre dispenser spring water bottle",
    caption: "18 L · Home & office dispenser",
  },
};

/**
 * Editorial studio bottle stage using real Kabudho Springs photography on #EFF2F4 limestone.
 * Subtle pointer-reactive 3D tilt + silky cross-fade between sizes and caps.
 */
export default function BottleStage({ active }: { active: BottleKey }) {
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });

  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ rx: -ny * 7, ry: nx * 9 });
  };

  const onLeave = () => setTilt({ rx: 0, ry: 0 });

  return (
    <div
      onPointerMove={onMove}
      onPointerLeave={onLeave}
      data-bottle-stage={active}
      className="relative h-full w-full overflow-hidden bg-[#EFF2F4]"
      style={{ perspective: "1200px" }}
    >
      {(Object.keys(BOTTLES) as BottleKey[]).map((key) => {
        const isCurrent = key === active;
        const item = BOTTLES[key];
        return (
          <div
            key={key}
            aria-hidden={!isCurrent}
            className="absolute inset-0 flex items-center justify-center p-4 transition-all duration-500 ease-[cubic-bezier(.22,1,.36,1)] min-[761px]:p-6"
            style={{
              opacity: isCurrent ? 1 : 0,
              transform: isCurrent
                ? `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg) scale(1)`
                : "scale(0.96)",
              pointerEvents: isCurrent ? "auto" : "none",
            }}
          >
            <div className="relative h-full w-full max-w-[380px]">
              <Image
                src={item.src}
                alt={item.alt}
                fill
                priority={key === "500ml-classic"}
                sizes="(max-width: 900px) 92vw, 44vw"
                className="object-contain"
              />
            </div>
          </div>
        );
      })}
      <p className="pointer-events-none absolute bottom-3.5 right-4 font-mono text-[11px] uppercase tracking-[.1em] text-[#14181D]/45">
        {BOTTLES[active].caption}
      </p>
    </div>
  );
}
