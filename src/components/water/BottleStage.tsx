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

export default function BottleStage({ active }: { active: BottleKey }) {
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });

  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ rx: -ny * 5, ry: nx * 7 });
  };

  const onLeave = () => setTilt({ rx: 0, ry: 0 });
  const current = BOTTLES[active];

  return (
    <div
      onPointerMove={onMove}
      onPointerLeave={onLeave}
      data-bottle-stage={active}
      className="relative h-full w-full overflow-hidden rounded-[28px] bg-[#F2F2F4]"
      style={{ perspective: "1200px" }}
    >
      <div className="sr-only" aria-hidden="true">
        {(Object.keys(BOTTLES) as BottleKey[]).map((key) => (
          <Image key={key} src={BOTTLES[key].src} alt="" width={16} height={20} />
        ))}
      </div>

      <div
        key={active}
        className="water-bottle-swap absolute inset-0 flex items-center justify-center px-6 pb-11 pt-4"
      >
        <div
          className="relative h-full w-full max-w-[380px] transition-transform duration-300 ease-out"
          style={{ transform: "rotateX(" + tilt.rx + "deg) rotateY(" + tilt.ry + "deg)" }}
        >
          <div className="water-bottle-float relative h-full w-full">
            <Image
              src={current.src}
              alt={current.alt}
              fill
              priority
              sizes="(max-width: 900px) 92vw, 44vw"
              className="object-contain drop-shadow-[0_24px_32px_rgba(17,17,19,0.12)]"
            />
          </div>
        </div>
      </div>

      <div className="pointer-events-none absolute inset-x-5 bottom-3.5 z-10 flex items-center justify-between gap-2 text-[12px] text-[#6E6E73]">
        <span>{current.caption}</span>
        <span className="font-medium text-[#111113]">{current.badge}</span>
      </div>
    </div>
  );
}