"use client";
import Image from "next/image";
import { useEffect, useRef } from "react";
import { site, displayFont, monoFont } from "@/config/site";
import { createCarton, type CartonApi, type CartonFrameInfo } from "@/components/three/carton-engine";
import { getAsset, webglOK } from "@/components/three/assets";
import OrderCard from "./OrderCard";

declare global {
  interface Window {
    /** debug / screenshot hook */
    __farmCarton?: { api: CartonApi; setQ(q: number | null): void };
  }
}

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (e0: number, e1: number, x: number) => { const t = clamp((x - e0) / (e1 - e0)); return t * t * (3 - 2 * t); };
/* Critically damped spring, integrated exactly so it is stable at any frame rate (v14). */
const Q_OMEGA = 4.8; // about 0.4 s catch-up
function springQ(x: number, v: number, T: number, w: number, dt: number): [number, number] {
  const y = x - T, ex = Math.exp(-w * dt), m = (v + w * y) * dt;
  return [T + (y + m) * ex, (v - w * m) * ex];
}

/**
 * The pinned, scroll-driven 3D carton (ported from Meadowlay v14 main.js + carton.js).
 * Every frame it reads the scroll position and follows it with a spring; the engine adds springy secondary motion,
 * redraws shadows only on change and lowers the resolution while moving on slow GPUs. Not gated on reduced motion.
 */
export default function CartonStage({ onFail }: { onFail: () => void }) {
  const c = site.carton;
  const trackRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const hostRef = useRef<HTMLDivElement>(null);
  const legendRef = useRef<HTMLUListElement>(null);
  const stepsRef = useRef<HTMLDivElement>(null);
  const orderRef = useRef<HTMLElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const taRef = useRef<HTMLSpanElement>(null);
  const tbRef = useRef<HTMLSpanElement>(null);
  const apiRef = useRef<CartonApi | null>(null);
  const failRef = useRef(onFail);

  useEffect(() => {
    const track = trackRef.current, stage = stageRef.current, host = hostRef.current, legendEl = legendRef.current;
    const stepsEl = stepsRef.current, orderEl = orderRef.current, svg = svgRef.current;
    if (!track || !stage || !host || !legendEl || !stepsEl || !orderEl || !svg) return;
    if (!webglOK()) { failRef.current(); return; }

    const canvas = document.createElement("canvas");
    canvas.setAttribute("aria-hidden", "true");
    host.appendChild(canvas);

    const callouts = [...stage.querySelectorAll<HTMLElement>(".callout")];
    const steps = [...stepsEl.querySelectorAll<HTMLElement>(".step")];
    const lines = [...svg.querySelectorAll<SVGGElement>("g")].map((g) => ({ p: g.querySelector("path")!, c: g.querySelector("circle")! }));
    const cal = callouts.map((el) => ({ el, w: 0, h: 0 }));
    const M = { W: 0, H: 0, ox: 0, oy: 0, navB: 84, headAR: 0, headAB: 0, headBR: 0, headBB: 0, cardL: 0, lw: 210, legendH: 0 };
    let carton: CartonApi | null = null, cancelled = false, raf = 0;
    let targetQ = 0, q = 0, qv = 0, manualQ: number | null = null, inView = false, compact = false, regionNow = true;
    let lastT = performance.now(), frameMs = 16;

    function measure() {
      M.W = host!.clientWidth; M.H = host!.clientHeight; M.ox = host!.offsetLeft; M.oy = host!.offsetTop;
      cal.forEach((k) => { k.w = k.el.offsetWidth; k.h = k.el.offsetHeight; });
      M.lw = Math.max(150, ...cal.map((k) => k.w));
      const cr = host!.getBoundingClientRect();
      const textRect = (e: HTMLElement) => {
        const g = document.createRange(); g.selectNodeContents(e);
        const rs = [...g.getClientRects()]; const r0 = e.getBoundingClientRect();
        return rs.length ? { right: Math.max(...rs.map((x) => x.right)), bottom: r0.bottom } : r0;
      };
      if (taRef.current && tbRef.current) {
        const a = textRect(taRef.current), b = textRect(tbRef.current);
        M.headAR = a.right - cr.left; M.headAB = a.bottom - cr.top; M.headBR = b.right - cr.left; M.headBB = b.bottom - cr.top;
      }
      M.cardL = orderEl!.offsetLeft - M.ox;
      const nb = document.querySelector("[data-nav-inner]");
      M.navB = nb ? nb.getBoundingClientRect().bottom + 10 : 84;
      // can the callouts fit around the carton? if not, they become a list under it
      compact = M.W <= 760 || M.W < 1160 || M.H < 560;
      stage!.classList.toggle("is-compact", compact);
      M.legendH = compact ? legendEl!.offsetHeight + 20 : 0;
      svg!.setAttribute("viewBox", "0 0 " + stage!.clientWidth + " " + stage!.clientHeight);
    }
    function sizeCanvas() {
      if (!carton) return;
      const w = host!.clientWidth, h = host!.clientHeight;
      if (w && h) carton.resize(w, h);
      measure(); regionNow = true;
    }
    const frac = (x0: number, y0: number, x1: number, y1: number) => ({ x0: x0 / M.W, y0: y0 / M.H, x1: x1 / M.W, y1: y1 / M.H });
    /* where the carton may be drawn: left of the order card, under the heading (or beside it), with room for labels */
    function targetRegion(ordering: boolean, u: number) {
      const { W, H } = M;
      if (!W || !H) return { x0: 0.04, x1: 0.96, y0: 0.14, y1: 0.9 };
      const pad = 22;
      if (W <= 760) return ordering ? frac(W * 0.03, H * 0.1, W * 0.97, H * 0.55) : frac(W * 0.03, H * 0.16, W * 0.97, H * 0.84 - M.legendH);
      const xr = ordering ? Math.min(W - pad, M.cardL - 28) : W - pad;
      const bottom = H - Math.max(24, H * 0.06) - (ordering ? 0 : M.legendH);
      const hR = (ordering ? M.headBR : M.headAR) + 22, hB = (ordering ? M.headBB : M.headAB) + 8;
      const top = M.navB + 6;
      const reserve = compact || ordering ? 0 : (M.lw + 56) * smooth(0.6, 1, u);
      const ar = 2.15 - 1.1 * u;
      const A = { x0: pad + reserve, y0: Math.max(top, hB), x1: xr - reserve, y1: bottom };
      const B = { x0: Math.max(pad, hR) + reserve, y0: top, x1: xr - reserve, y1: bottom };
      const sc = (r: typeof A) => Math.min((r.x1 - r.x0) / ar, r.y1 - r.y0);
      const r = sc(B) > sc(A) * 1.04 ? B : A;
      return frac(r.x0, r.y0, r.x1, r.y1);
    }
    function placeSteps() { stepsEl!.style.bottom = compact ? legendEl!.offsetHeight + 30 + "px" : ""; }
    /* callouts: two tidy columns outside the carton, kept apart by a collision pass, inside the canvas */
    function placeCallouts(u: number, ordering: boolean) {
      const showAmt = ordering ? 0 : smooth(0.9, 0.99, u);
      legendEl!.style.opacity = compact ? showAmt.toFixed(3) : "0";
      const hide = !carton || compact || showAmt < 0.001;
      cal.forEach((k) => { k.el.style.opacity = hide ? "0" : showAmt.toFixed(3); });
      svg!.style.opacity = hide ? "0" : showAmt.toFixed(3);
      placeSteps();
      if (compact) {
        legendEl!.style.left = M.ox + 18 + "px"; legendEl!.style.width = M.W - 36 + "px";
        legendEl!.style.top = M.oy + M.H - legendEl!.offsetHeight - 12 + "px";
        return;
      }
      if (hide || !carton) return;
      const bb = carton.bbox, A = carton.anchors, W = M.W, H = M.H, padX = 16, gap = 36;
      const cols: { L: number[]; R: number[] } = { L: [], R: [] };
      cal.forEach((k, i) => { cols[k.el.dataset.side === "left" ? "L" : "R"].push(i); });
      const place = (idxs: number[], side: "L" | "R") => {
        if (!idxs.length) return;
        const wmax = Math.max(...idxs.map((i) => cal[i].w));
        const edge = side === "R" ? Math.min(bb.maxX + gap, W - padX - wmax) : Math.max(bb.minX - gap, padX + wmax);
        const items = idxs.map((i) => ({ i, ay: A[i].y, h: cal[i].h, y: 0 })).sort((a, b) => a.ay - b.ay);
        const yMin = M.navB + 6, yMax = H - 14, gapY = 12;
        items.forEach((it, k) => { it.y = Math.max(it.ay, k ? items[k - 1].y + items[k - 1].h / 2 + gapY + it.h / 2 : yMin + it.h / 2); });
        for (let k = items.length - 1; k >= 0; k--) {
          const lim = k === items.length - 1 ? yMax - items[k].h / 2 : items[k + 1].y - items[k + 1].h / 2 - gapY - items[k].h / 2;
          if (items[k].y > lim) items[k].y = lim;
        }
        items.forEach((it) => {
          const k = cal[it.i], x = side === "R" ? edge : edge - k.w, y = it.y - k.h / 2;
          k.el.style.transform = "translate3d(" + (M.ox + x).toFixed(1) + "px," + (M.oy + y).toFixed(1) + "px,0)";
          const L = lines[it.i]; if (!L) return;
          const ax = M.ox + A[it.i].x, ay = M.oy + A[it.i].y, ex = M.ox + (side === "R" ? edge - 6 : edge + 6), ey = M.oy + it.y, dir = side === "R" ? -1 : 1;
          L.p.setAttribute("d", "M" + ax.toFixed(1) + "," + ay.toFixed(1) + " L" + (ex + dir * 16).toFixed(1) + "," + ey.toFixed(1) + " L" + ex.toFixed(1) + "," + ey.toFixed(1));
          L.c.setAttribute("cx", ax.toFixed(1)); L.c.setAttribute("cy", ay.toFixed(1));
        });
      };
      place(cols.L, "L"); place(cols.R, "R");
    }
    function updateUI(info: CartonFrameInfo | null) {
      const u = info ? info.u : carton ? carton.uOf(q) : 0;
      const ordering = q > 0.9;
      stage!.classList.toggle("is-ordering", ordering);
      const s = q < 0.1 ? 0 : q < 0.36 ? 1 : q < 0.8 ? 2 : -1;
      steps.forEach((el, i) => el.classList.toggle("is-on", i === s));
      placeCallouts(u, ordering);
    }
    function tick() {
      raf = requestAnimationFrame(tick);
      const now = performance.now(), raw = (now - lastT) / 1000, dt = Math.min(0.1, raw);
      lastT = now;
      frameMs = frameMs * 0.75 + Math.min(400, raw * 1000) * 0.25;
      if (!carton || !inView) return;
      const k = 1 - Math.exp(-dt * 6.5);
      if (manualQ !== null) targetQ = manualQ;
      else {
        const r = track!.getBoundingClientRect(), span = track!.offsetHeight - window.innerHeight;
        if (span > 0) targetQ = clamp(-r.top / span);
      }
      [q, qv] = springQ(q, qv, targetQ, Q_OMEGA, Math.min(0.25, raw));
      if (Math.abs(targetQ - q) < 0.00015 && Math.abs(qv) < 0.002) { q = targetQ; qv = 0; }
      q = clamp(q);
      const ordering = q > 0.9;
      const tr = targetRegion(ordering, carton.uOf(q));
      const S = carton.state;
      let moved = false;
      for (const kk of ["x0", "x1", "y0", "y1"] as const) {
        const d = tr[kk] - S.region[kk];
        if (regionNow) { S.region[kk] = tr[kk]; moved = true; }
        else if (Math.abs(d) > 0.0004) { S.region[kk] += d * k; moved = true; }
        else if (d !== 0) { S.region[kk] = tr[kk]; moved = true; }
      }
      regionNow = false;
      const qMoved = S.q !== q;
      if (qMoved) S.q = q;
      const wob = carton.advance(Math.min(0.25, raw)); // springy secondary motion (eggs settle, lid lands)
      const motion = qMoved || moved || wob;
      if (motion) carton.markDirty();
      const info = carton.frame(frameMs, motion);
      if (info) updateUI(info);
    }

    const onPointer = (e: PointerEvent) => {
      if (!carton || !inView) return;
      const w = window.innerWidth || 1, h = window.innerHeight || 1;
      carton.pointer((e.clientX / w) * 2 - 1, (e.clientY / h) * 2 - 1);
    };
    const fine = window.matchMedia("(pointer: fine)").matches;
    if (fine) window.addEventListener("pointermove", onPointer, { passive: true });
    const io = new IntersectionObserver((e) => { inView = e[0].isIntersecting; }, { rootMargin: "60% 0px 60% 0px" });
    io.observe(track);
    const roCanvas = new ResizeObserver(sizeCanvas);
    const roStage = new ResizeObserver(() => { measure(); regionNow = true; carton?.markDirty(); });
    const onLost = (e: Event) => { e.preventDefault(); failRef.current(); };
    canvas.addEventListener("webglcontextlost", onLost);

    createCarton({
      canvasEl: canvas, getAsset, label: c.lid,
      // next/font family lists, so the lid label uses the same self-hosted fonts
      fonts: { display: displayFont.style.fontFamily, mono: monoFont.style.fontFamily },
    })
      .catch((e) => { console.warn("carton failed", e); return null; })
      .then((api) => {
        if (cancelled) { api?.destroy(); return; }
        if (!api) { failRef.current(); return; }
        carton = api; apiRef.current = api;
        stage.classList.add("gl");
        measure(); sizeCanvas(); measure();
        api.state.q = q; api.markDirty();
        roCanvas.observe(host); roStage.observe(stage);
        document.fonts?.ready.then(() => { measure(); regionNow = true; });
        updateUI(api.frame());
        window.__farmCarton = { api, setQ: (v) => { manualQ = v; } };
        lastT = performance.now();
        raf = requestAnimationFrame(tick);
      });

    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      io.disconnect(); roCanvas.disconnect(); roStage.disconnect();
      if (fine) window.removeEventListener("pointermove", onPointer);
      canvas.removeEventListener("webglcontextlost", onLost);
      carton?.destroy(); apiRef.current = null;
      if (window.__farmCarton?.api === carton) delete window.__farmCarton;
      canvas.remove();
      stage.classList.remove("gl", "is-ordering", "is-compact");
    };
  }, [c.lid]);

  return (
    <div className="eggs__track" ref={trackRef}>
      <div className="eggs__stage" ref={stageRef}>
        <div className="eggs__canvas" ref={hostRef} />
        <div className="eggs__fallback">
          <Image src={c.fallbackImage.src} alt={c.fallbackImage.alt} width={1200} height={800} sizes="80vw" />
        </div>

        <div className="wrap eggs__head">
          <p className="label">{c.label}</p>
          <h2 className="h2" id="eggs-title">
            <span className="t t--a" ref={taRef}>{c.title} <em>{c.titleEm}</em></span>
            <span className="t t--b" aria-hidden="true" ref={tbRef}>{c.orderTitle} <em>{c.orderTitleEm}</em></span>
          </h2>
        </div>

        <div className="wrap eggs__steps" ref={stepsRef}>
          {c.steps.map((s, i) => (
            <p key={s.label} className={"step" + (i === 0 ? " is-on" : "")}>
              <span className="label">{s.label}</span>
              {s.text}
            </p>
          ))}
        </div>

        <svg className="callouts__lines" aria-hidden="true" ref={svgRef}>
          {c.callouts.map((k) => (
            <g key={k.title}><path /><circle r="4.5" /></g>
          ))}
        </svg>
        <ul className="callouts" aria-label="What is in the carton">
          {c.callouts.map((k) => (
            <li key={k.title} className="callout" data-side={k.side}>
              <span className="callout__text"><b>{k.title}</b><small>{k.detail}</small></span>
            </li>
          ))}
        </ul>
        <ul className="legend" ref={legendRef} aria-hidden="true">
          {c.callouts.map((k) => (
            <li key={k.title}><b>{k.title}</b><small>{k.detail}</small></li>
          ))}
        </ul>

        <OrderCard ref={orderRef} onShell={(s) => apiRef.current?.setColor(s)} />
      </div>
    </div>
  );
}
