"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { site } from "@/config/site";
import { buttonClass } from "@/components/ui/Button";

/** Fixed liquid-glass navigation. Turns solid after the hero; adapts to glacial spring-water branding on /water. */
export default function Navbar() {
  const [solid, setSolid] = useState(false);
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const onHome = pathname === "/";
  const onWater = pathname === "/water";
  const solidNav = !onHome && !onWater;
  const to = (href: string) => (href.startsWith("#") && !onHome ? "/" + href : href);

  useEffect(() => {
    const hero = document.getElementById(onWater ? "water-hero" : "top");
    const on = () => setSolid(solidNav || !hero || window.scrollY > hero.offsetHeight - 90);
    on();
    window.addEventListener("scroll", on, { passive: true });
    window.addEventListener("resize", on);
    return () => { window.removeEventListener("scroll", on); window.removeEventListener("resize", on); };
  }, [solidNav, onWater]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    window.addEventListener("keydown", onKey);
    window.__lenis?.stop();
    return () => { window.removeEventListener("keydown", onKey); window.__lenis?.start(); };
  }, [open]);

  if (onWater) {
    const waterLinks = [
      { label: "Farm", href: "/" },
      { label: "Water", href: "/water" },
      { label: "Track Order", href: "/orders" },
    ];
    return (
      <header className="fixed inset-x-0 top-0 z-50 border-b border-[#14181D]/10 bg-[#F8F7F4]/92 text-[#14181D] backdrop-blur-md">
        <div className="wrap flex h-16 items-center justify-between gap-6">
          <Link
            href="/water"
            className="font-display text-[21px] font-normal tracking-[-.015em] text-[#14181D] no-underline min-[761px]:text-[23px]"
            aria-label="Kabudho Springs, home"
            onClick={() => setOpen(false)}
          >
            Kabudho Springs
          </Link>

          <nav className="hidden items-center gap-9 text-[14.5px] font-normal min-[821px]:flex" aria-label="Water navigation">
            {waterLinks.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className={
                  "no-underline transition-colors hover:text-[#163A63] " +
                  (pathname === l.href
                    ? "border-b border-[#163A63] pb-0.5 text-[#14181D]"
                    : "text-[#5A626B]")
                }
                aria-current={pathname === l.href ? "page" : undefined}
              >
                {l.label}
              </Link>
            ))}
            <a
              href="#water-order"
              className="inline-flex h-9 items-center justify-center bg-[#14181D] px-5 text-[13.5px] font-medium text-[#F8F7F4] no-underline transition-colors hover:bg-[#163A63]"
              onClick={() => setOpen(false)}
            >
              Order
            </a>
          </nav>

          <div className="flex items-center gap-3 min-[821px]:hidden">
            <a
              href="#water-order"
              className="inline-flex h-9 items-center justify-center whitespace-nowrap bg-[#14181D] px-4 text-[13px] font-medium text-[#F8F7F4] no-underline"
              onClick={() => setOpen(false)}
            >
              Order
            </a>
            <button
              type="button"
              className="grid h-9 w-9 place-items-center text-[#14181D]"
              aria-expanded={open}
              aria-controls="mobile-menu"
              aria-label={open ? "Close menu" : "Open menu"}
              onClick={() => setOpen((o) => !o)}
            >
              <span className="relative block h-3 w-5" aria-hidden="true">
                <span className={"absolute left-0 h-[1.5px] w-5 bg-current transition-transform duration-300 " + (open ? "top-1.5 rotate-45" : "top-0")} />
                <span className={"absolute left-0 h-[1.5px] w-5 bg-current transition-transform duration-300 " + (open ? "top-1.5 -rotate-45" : "top-3")} />
              </span>
            </button>
          </div>
        </div>

        <div
          id="mobile-menu"
          className={
            "border-t border-[#14181D]/10 bg-[#F8F7F4] px-[var(--pad)] py-5 text-[#14181D] min-[821px]:hidden " +
            (open ? "block" : "hidden")
          }
          hidden={!open}
        >
          <nav aria-label="Mobile water navigation">
            <ul className="flex flex-col">
              {waterLinks.map((l) => (
                <li key={l.href} className="border-b border-[#14181D]/10 last:border-0">
                  <Link href={l.href} className="block py-3 font-display text-[22px] no-underline" onClick={() => setOpen(false)}>
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </header>
    );
  }

  const light = !solid && !open;
  return (
    <header className={"pointer-events-none fixed inset-x-0 top-0 z-50 px-[var(--pad)] pt-2.5 transition-colors duration-300 " + (light ? "text-cream" : "text-brown")}>
      <div data-nav-inner className={"glass pointer-events-auto relative mx-auto flex h-14 max-w-[1400px] items-center gap-8 rounded-full pl-[22px] pr-2 " + (light ? "" : "glass--solid")}>
        <Link href={to("#top")} className="mr-auto flex items-center gap-2.5 font-display text-[19px] font-medium tracking-[-.01em] no-underline min-[761px]:text-[22px]" aria-label={site.name + ", home"} onClick={() => setOpen(false)}>
          <svg className="h-[19px] w-[15px] text-accent" viewBox="0 0 24 30" aria-hidden="true"><path d="M12 1C6.5 1 2 11 2 19a10 10 0 0 0 20 0C22 11 17.5 1 12 1z" fill="currentColor" /></svg>
          <span className="whitespace-nowrap max-[420px]:hidden">{site.name}</span>
          <span className="whitespace-nowrap min-[421px]:hidden">{site.shortName}</span>
        </Link>
        <nav className="hidden gap-[30px] text-[15px] font-medium min-[1001px]:flex" aria-label="Main">
          {site.nav.map((l) => (
            <Link key={l.href} href={to(l.href)} className="no-underline opacity-90 hover:opacity-100 hover:underline hover:underline-offset-[5px]">{l.label}</Link>
          ))}
          <Link href="/orders" className={"no-underline opacity-90 hover:opacity-100 hover:underline hover:underline-offset-[5px]" + (pathname === "/orders" ? " underline underline-offset-[5px]" : "")} aria-current={pathname === "/orders" ? "page" : undefined} data-nav-orders>My Orders</Link>
        </nav>
        <Link href={to(site.cta.href)} className={buttonClass("accent", "sm", "max-[760px]:!min-h-[38px] max-[760px]:!px-4")} onClick={() => setOpen(false)}>{site.cta.label}</Link>
        <button
          type="button"
          className="-ml-4 grid h-10 w-10 place-items-center rounded-full min-[1001px]:hidden"
          aria-expanded={open}
          aria-controls="mobile-menu"
          aria-label={open ? "Close menu" : "Open menu"}
          onClick={() => setOpen((o) => !o)}
        >
          <span className="relative block h-3 w-5" aria-hidden="true">
            <span className={"absolute left-0 h-[1.5px] w-5 bg-current transition-transform duration-300 " + (open ? "top-1.5 rotate-45" : "top-0")} />
            <span className={"absolute left-0 h-[1.5px] w-5 bg-current transition-transform duration-300 " + (open ? "top-1.5 -rotate-45" : "top-3")} />
          </span>
        </button>
      </div>
      <div
        id="mobile-menu"
        className={"pointer-events-auto fixed inset-x-[var(--pad)] top-[76px] origin-top rounded-3xl bg-cream p-6 text-brown shadow-[0_30px_60px_-30px_rgba(0,0,0,.5)] transition-[opacity,transform] duration-300 min-[1001px]:hidden " + (open ? "opacity-100" : "pointer-events-none -translate-y-2 opacity-0")}
        hidden={!open}
      >
        <nav aria-label="Mobile">
          <ul className="flex flex-col">
            {site.nav.map((l) => (
              <li key={l.href} className="border-b border-line last:border-0">
                <Link href={to(l.href)} className="block py-3.5 font-display text-2xl no-underline" onClick={() => setOpen(false)}>{l.label}</Link>
              </li>
            ))}
            <li>
              <Link href="/orders" className="block py-3.5 font-display text-2xl no-underline" onClick={() => setOpen(false)} data-nav-orders-mobile>My Orders</Link>
            </li>
          </ul>
        </nav>
      </div>
    </header>
  );
}
