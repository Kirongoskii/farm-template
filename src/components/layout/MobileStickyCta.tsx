"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";

export default function MobileStickyCta() {
  const pathname = usePathname();
  const isHome = pathname === "/";
  const [targetVisible, setTargetVisible] = useState(false);
  const [footerVisible, setFooterVisible] = useState(false);
  const [scrolledPastHero, setScrolledPastHero] = useState(false);

  useEffect(() => {
    if (!isHome) return;
    const onScroll = () => setScrolledPastHero(window.scrollY > 280);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });

    const targetEl = document.getElementById("order");
    const footerEl = document.querySelector("footer");
    const obs = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.target === targetEl) setTargetVisible(entry.isIntersecting);
          if (entry.target === footerEl) setFooterVisible(entry.isIntersecting);
        }
      },
      { threshold: 0.08 }
    );
    if (targetEl) obs.observe(targetEl);
    if (footerEl) obs.observe(footerEl);

    return () => {
      window.removeEventListener("scroll", onScroll);
      obs.disconnect();
    };
  }, [isHome]);

  const show = isHome && scrolledPastHero && !targetVisible && !footerVisible;

  useEffect(() => {
    if (show) {
      document.body.dataset.mobileCta = "1";
    } else {
      delete document.body.dataset.mobileCta;
    }
    return () => {
      delete document.body.dataset.mobileCta;
    };
  }, [show]);

  if (!show) return null;

  return (
    <div
      className="fixed inset-x-0 bottom-0 z-30 border-t border-brown/15 bg-cream/95 px-4 pt-2.5 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur-md min-[761px]:hidden"
      role="region"
      aria-label="Quick order"
    >
      <button
        type="button"
        onClick={() => document.getElementById("order")?.scrollIntoView({ behavior: "smooth" })}
        className="flex min-h-[48px] w-full cursor-pointer items-center justify-center rounded-full bg-brown text-[15px] font-semibold text-cream transition-[opacity,transform] active:scale-[0.98] hover:opacity-90"
      >
        Order fresh eggs
      </button>
    </div>
  );
}
