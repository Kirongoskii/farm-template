"use client";
import { useEffect, useRef, type ReactNode } from "react";

/**
 * Adds "is-in" when the element scrolls into view, for the CSS reveal (clip) or rise (fade up) effects.
 * Deliberately not gated on prefers-reduced-motion: these are short, non-vestibular transitions.
 */
export default function Reveal({ children, className = "", effect = "rise", as: Tag = "div", delay = 0 }: { children: ReactNode; className?: string; effect?: "rise" | "reveal"; as?: "div" | "figure" | "li"; delay?: number }) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!("IntersectionObserver" in window)) { el.classList.add("is-in"); return; }
    const io = new IntersectionObserver((entries) => {
      if (entries[0].isIntersecting) { el.classList.add("is-in"); io.disconnect(); }
    }, { rootMargin: "0px 0px -10% 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    <Tag ref={ref as any} className={effect + " " + className} style={delay ? { transitionDelay: delay + "ms" } : undefined}>
      {children}
    </Tag>
  );
}
