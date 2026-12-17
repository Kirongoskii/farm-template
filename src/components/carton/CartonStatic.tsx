import Image from "next/image";
import { site } from "@/config/site";
import OrderCard from "./OrderCard";

/** The carton section without 3D: used when site.features.carton3d is false, while the 3D loads, and when WebGL is unavailable. */
export default function CartonStatic() {
  const c = site.carton;
  return (
    <div className="wrap py-[clamp(72px,10vw,140px)]">
      <p className="label mb-3">{c.label}</p>
      <h2 className="h2 mb-10 max-w-[14ch]" id="eggs-title">{c.title} <em>{c.titleEm}</em></h2>
      <div className="grid items-center gap-[var(--gap)] min-[901px]:grid-cols-12">
        <div className="min-[901px]:col-span-7">
          <Image src={c.fallbackImage.src} alt={c.fallbackImage.alt} width={1200} height={800} sizes="(max-width: 900px) 100vw, 58vw" className="h-auto w-full" />
          <ul className="mt-8 grid grid-cols-2 gap-x-6 gap-y-4 min-[761px]:grid-cols-4">
            {c.callouts.map((k) => (
              <li key={k.title} className="border-t-[1.5px] border-brown pt-2">
                <b className="block font-display text-[15px] font-medium leading-tight">{k.title}</b>
                <small className="mt-0.5 block font-mono text-[10px] font-medium uppercase tracking-[.06em]">{k.detail}</small>
              </li>
            ))}
          </ul>
        </div>
        <div className="min-[901px]:col-span-5">
          <OrderCard />
        </div>
      </div>
    </div>
  );
}
