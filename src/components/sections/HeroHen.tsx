"use client";
import { useEffect, useRef } from "react";
import { createHen, type HenApi } from "@/components/three/hen-engine";
import { getAsset, webglOK } from "@/components/three/assets";

/**
 * The 3D hen ("Hen" by vinish.dev, CC BY 4.0). She walks in, pecks, follows the cursor with her head,
 * reacts to clicks and walks off when you scroll. Animations are not gated on prefers-reduced-motion.
 * If WebGL or the model fails, nothing is shown and the hero video stays sharp.
 */
export default function HeroHen() {
  const hostRef = useRef<HTMLDivElement>(null);
  const sayRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    const hero = host?.closest<HTMLElement>(".hero");
    if (!host || !hero || !webglOK()) return;
    // a fresh canvas per mount, so a remount never reuses a lost WebGL context
    const canvas = document.createElement("canvas");
    host.appendChild(canvas);
    let api: HenApi | null = null, cancelled = false, raf = 0, last = performance.now(), lastTick = last;
    const ro = new ResizeObserver(() => api?.resize(hero.clientWidth, hero.clientHeight));
    const tick = () => {
      const now = performance.now();
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now; lastTick = now;
      api?.update(dt);
    };
    const loop = () => { tick(); raf = requestAnimationFrame(loop); };
    // keeps her moving if requestAnimationFrame is throttled
    const watchdog = window.setInterval(() => { if (performance.now() - lastTick > 300) tick(); }, 66);
    const onLost = (e: Event) => { e.preventDefault(); hero.classList.remove("hen-on"); api?.destroy(); api = null; };
    canvas.addEventListener("webglcontextlost", onLost);

    createHen({ canvasEl: canvas, heroEl: hero, sayEl: sayRef.current, getAsset, reduced: false })
      .catch((e) => { console.warn("3D hen unavailable:", e && e.message); return null; })
      .then((a) => {
        if (cancelled) { a?.destroy(); return; }
        if (!a) return;
        api = a;
        api.resize(hero.clientWidth, hero.clientHeight);
        ro.observe(hero);
        hero.classList.add("hen-on");
        last = performance.now();
        raf = requestAnimationFrame(loop);
      });

    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      window.clearInterval(watchdog);
      ro.disconnect();
      canvas.removeEventListener("webglcontextlost", onLost);
      hero.classList.remove("hen-on", "is-hen-hover");
      api?.destroy();
      canvas.remove();
    };
  }, []);

  return (
    <>
      <div ref={hostRef} className="hero__hen" aria-hidden="true" />
      <span ref={sayRef} className="hero__say" aria-hidden="true" />
    </>
  );
}
