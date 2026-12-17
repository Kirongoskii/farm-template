"use client";
import { useEffect, useRef } from "react";

/** Muted looping background video: fades in once playing, pauses while the hero is off screen. Plays under reduced motion too. */
export default function HeroVideo({ src }: { src: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    const on = () => v.classList.add("is-on");
    v.addEventListener("playing", on, { once: true });
    v.play().catch(() => {});
    const io = new IntersectionObserver((e) => {
      if (e[0].isIntersecting) v.play().catch(() => {});
      else v.pause();
    }, { rootMargin: "80px 0px" });
    io.observe(v);
    return () => { io.disconnect(); v.removeEventListener("playing", on); };
  }, []);
  return <video ref={ref} className="absolute inset-0 h-full w-full object-cover transition-[filter,transform,opacity] duration-700" src={src} muted loop playsInline autoPlay preload="auto" />;
}
