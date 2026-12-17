"use client";
import { useEffect } from "react";
import Lenis from "lenis";

/**
 * Lenis smooth scrolling (lerp mode, frame-rate independent).
 * respectReducedMotion: false keeps it smooth when Windows "Animation effects" is off, as on the original site.
 * anchors: true makes every <a href="#..."> glide to its section (it honours the scroll-padding-top in globals.css, so headings clear the fixed nav).
 */
export default function SmoothScroll() {
  useEffect(() => {
    const lenis = new Lenis({ lerp: 0.085, smoothWheel: true, autoRaf: true, anchors: true, respectReducedMotion: false });
    window.__lenis = lenis;
    return () => { lenis.destroy(); if (window.__lenis === lenis) delete window.__lenis; };
  }, []);
  return null;
}
