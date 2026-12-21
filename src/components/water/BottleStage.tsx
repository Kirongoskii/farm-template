"use client";
import { useState, type PointerEvent } from "react";
import Image from "next/image";

export type BottleKey = "500ml-classic" | "500ml-sports" | "5l" | "18l";

const BOTTLES: Record<BottleKey, { src: string; alt: string; caption: string; badge: string }> = {
  "500ml-classic": {
    src: "/water/kabudho-500ml-classic.webp",
    alt: "Kabudho Springs 500 ml natural highland spring water bottle with classic cap",
    caption: "500 ml · Classic cap",
    badge: "Case of 12 · KSh 480",
  },
  "500ml-sports": {
    src: "/water/kabudho-500ml-sports.webp",
    alt: "Kabudho Springs 500 ml natural highland spring water bottle with sports flip-top cap",
    caption: "500 ml · Sports flip-top cap",
    badge: "Case of 12 · KSh 480",
  },
  "5l": {
    src: "/water/kabudho-5l.webp",
    alt: "Kabudho Springs 5 litre natural highland spring water bottle with moulded carry handle",
    caption: "5 L · Family handle bottle",
    badge: "Single bottle · KSh 180",
  },
  "18l": {
    src: "/water/kabudho-18l.webp",
    alt: "Kabudho Springs 18 litre returnable dispenser spring water bottle",
    caption: "18 L · Home & office dispenser",
    badge: "Dispenser refill · KSh 450",
  },
};

/**
 * Commercial beverage studio bottle stage using real Kabudho Springs photography.
 * Features a subtle radial softbox highlight, continuous calm breathing float,
 * crisp keyed swap transition on format/cap change, and pointer-reactive 3D tilt.
 */
export default function BottleStage({ active }: { active: BottleKey }) {
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });

  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ rx: -ny * 6, ry: nx * 8 });
  };

  const onLeave = () => setTilt({ rx: 0, ry: 0 });
  const current = BOTTLES[active];

  return (
    <div
      onPointerMove={onMove}
      onPointerLeave={onLeave}
      data-bottle-stage={active}
      className="relative h-full w-full overflow-hidden border border-[#DCE6F0] bg-[#F2F3F5] shadow-[0_24px_48px_-32px_rgba(9,43,77,0.28)]"
      style={{ perspective: "1200px" }}
    >
      {/* Subtle radial studio softbox highlight behind the bottle */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(circle at 50% 48%, rgba(255,255,255,0.72) 0%, rgba(242,243,245,0.35) 46%, rgba(220,230,240,0.22) 100%)",
        }}
      />

      {/* Subtle sunlit water-caustics top ribbon */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-12 overflow-hidden">
        <Image
          src="/water/water-caustics-surface.webp"
          alt=""
          fill
          sizes="(max-width: 900px) 92vw, 44vw"
          className="object-cover opacity-30"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#0C355E]/10 via-[#F2F3F5]/65 to-[#F2F3F5]" />
      </div>

      {/* Crisp brand top hairline */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-10 h-[3px] bg-gradient-to-r from-[#092B4D] via-[#1B6BB5] to-[#092B4D]/50" />

      {/* Quiet studio corner spec */}
      <div className="pointer-events-none absolute left-4 top-3.5 z-10 flex items-center gap-2 font-mono text-[10px] uppercase tracking-[.12em] text-[#092B4D]/80">
        <span className="inline-block h-1.5 w-1.5 rounded-full bg-[#1B6BB5]" />
        <span>Sealed at Source</span>
      </div>
      <div className="pointer-events-none absolute right-4 top-3.5 z-10 font-mono text-[10px] uppercase tracking-[.12em] text-[#092B4D]/65">
        pH 7.4
      </div>

      {/* Preload hidden images so swaps are instantaneous */}
      <div className="sr-only" aria-hidden="true">
        {(Object.keys(BOTTLES) as BottleKey[]).map((key) => (
          <Image key={key} src={BOTTLES[key].src} alt="" width={16} height={20} />
        ))}
      </div>

      {/* Active bottle with keyed swap animation + continuous breathing float + pointer 3D tilt */}
      <div
        key={active}
        className="water-bottle-swap absolute inset-0 flex items-center justify-center px-5 pb-10 pt-8 min-[761px]:px-7 min-[761px]:pb-11 min-[761px]:pt-9"
      >
        <div
          className="relative h-full w-full max-w-[360px] transition-transform duration-300 ease-out"
          style={{ transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)` }}
        >
          <div className="water-bottle-float relative h-full w-full">
            <Image
              src={current.src}
              alt={current.alt}
              fill
              priority
              sizes="(max-width: 900px) 92vw, 44vw"
              className="object-contain"
            />
          </div>
        </div>
      </div>

      <div className="pointer-events-none absolute inset-x-4 bottom-2.5 z-10 flex items-center justify-between gap-2 border-t border-[#DCE6F0] pt-2 font-mono text-[10.5px] uppercase tracking-[.1em] text-[#092B4D]/80">
        <span>{current.caption}</span>
        <span className="font-medium text-[#1B6BB5]">{current.badge}</span>
      </div>
    </div>
  );
}
