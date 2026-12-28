"use client";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { site, waLink } from "@/config/site";

/**
 * Floating WhatsApp chat button (bottom right). Hidden on /water where every product card,
 * sticky order bar, wholesale form, and footer already provide direct WhatsApp actions.
 */
export default function WhatsAppButton() {
  const pathname = usePathname();
  const onWater = pathname?.startsWith("/water") ?? false;
  const [show, setShow] = useState(false);

  useEffect(() => {
    if (onWater) return;
    let raf = 0;
    const check = () => {
      raf = 0;
      const track = document.querySelector(".eggs__track");
      let inCarton = false;
      if (track) {
        const r = track.getBoundingClientRect();
        inCarton = r.top < window.innerHeight * 0.5 && r.bottom > window.innerHeight * 0.5;
      }
      const ord = document.getElementById("order")?.getBoundingClientRect();
      const inOrder = !!ord && ord.top < window.innerHeight * 0.6 && ord.bottom > window.innerHeight * 0.4;
      const footer = document.querySelector("footer")?.getBoundingClientRect();
      const inFooter = !!footer && footer.top < window.innerHeight - 60;
      setShow(window.scrollY > window.innerHeight * 0.35 && !inCarton && !inOrder && !inFooter);
    };
    const on = () => {
      if (!raf) raf = requestAnimationFrame(check);
    };
    check();
    window.addEventListener("scroll", on, { passive: true });
    window.addEventListener("resize", on);
    return () => {
      window.removeEventListener("scroll", on);
      window.removeEventListener("resize", on);
      cancelAnimationFrame(raf);
    };
  }, [onWater]);

  if (onWater) return null;

  return (
    <a
      data-wa-button
      aria-hidden={!show}
      tabIndex={show ? 0 : -1}
      href={waLink()}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={"Chat with " + site.name + " on WhatsApp"}
      className={"fixed bottom-4 right-4 z-40 grid h-11 w-11 place-items-center min-[761px]:h-12 min-[761px]:w-12 rounded-full bg-[#25D366] text-white shadow-[0_12px_30px_-10px_rgba(0,0,0,.55)] transition-[opacity,transform] duration-300 hover:scale-105 min-[761px]:bottom-6 min-[761px]:right-6 " + (show ? "opacity-100" : "pointer-events-none translate-y-3 opacity-0")}
    >
      <svg viewBox="0 0 32 32" width="24" height="24" aria-hidden="true" fill="currentColor">
        <path d="M16.04 3C9.14 3 3.53 8.6 3.53 15.5c0 2.2.58 4.36 1.68 6.26L3.4 28.4l6.82-1.78a12.48 12.48 0 0 0 5.82 1.45h.01c6.9 0 12.5-5.6 12.5-12.5S22.94 3 16.04 3zm0 22.9h-.01a10.4 10.4 0 0 1-5.3-1.45l-.38-.23-4.05 1.06 1.08-3.95-.25-.4a10.36 10.36 0 0 1-1.6-5.53c0-5.74 4.68-10.41 10.42-10.41 2.78 0 5.4 1.08 7.36 3.05a10.34 10.34 0 0 1 3.05 7.37c0 5.74-4.67 10.5-10.32 10.5zm5.71-7.8c-.31-.16-1.85-.91-2.14-1.02-.29-.1-.5-.16-.71.16-.21.31-.81 1.02-1 1.23-.18.21-.37.23-.68.08-.31-.16-1.32-.49-2.51-1.55-.93-.83-1.56-1.85-1.74-2.16-.18-.31-.02-.48.14-.64.14-.14.31-.37.47-.55.16-.18.21-.31.31-.52.1-.21.05-.39-.03-.55-.08-.16-.71-1.7-.97-2.33-.25-.61-.51-.53-.71-.54h-.6c-.21 0-.55.08-.83.39-.29.31-1.09 1.07-1.09 2.6 0 1.53 1.12 3.02 1.27 3.23.16.21 2.2 3.36 5.33 4.71.75.32 1.33.51 1.78.66.75.24 1.43.2 1.97.12.6-.09 1.85-.76 2.11-1.49.26-.73.26-1.36.18-1.49-.08-.13-.28-.21-.6-.36z" />
      </svg>
    </a>
  );
}
