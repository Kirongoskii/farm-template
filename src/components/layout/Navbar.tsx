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
    const overDark = !solid && !open;
    return (
      <header className={"pointer-events-none fixed inset-x-0 top-0 z-50 px-[var(--pad)] pt-2.5 transition-colors duration-300 " + (overDark ? "text-white" : "text-[#071826]")}>
        <div
          data-nav-inner
          className={
            "pointer-events-auto relative mx-auto flex h-14 max-w-[1400px] items-center gap-6 rounded-full border pl-[22px] pr-2 backdrop-blur-xl transition-all duration-300 " +
            (overDark
              ? "border-white/15 bg-[#061829]/55 shadow-[0_14px_34px_-18px_rgba(0,0,0,0.65)]"
              : "border-[#071826]/10 bg-white/88 shadow-[0_14px_34px_-22px_rgba(7,24,38,0.25)]")
          }
        >
          <Link
            href="/water"
            className="mr-auto flex items-center gap-2.5 font-display text-[19px] font-medium tracking-[-.01em] no-underline min-[761px]:text-[22px]"
            aria-label="Kabudho Springs, home"
            onClick={() => setOpen(false)}
          >
            <svg className="h-[19px] w-[15px] text-[#24B8CC]" viewBox="0 0 24 30" aria-hidden="true">
              <path d="M12 1C6.5 1 2 11 2 19a10 10 0 0 0 20 0C22 11 17.5 1 12 1z" fill="currentColor" />
            </svg>
            <span className="whitespace-nowrap">Kabudho Springs</span>
          </Link>
          <nav className="hidden gap-[30px] text-[15px] font-medium min-[901px]:flex" aria-label="Water navigation">
            {waterLinks.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className={
                  "no-underline transition-opacity hover:opacity-100 hover:underline hover:underline-offset-[5px] " +
                  (pathname === l.href
                    ? overDark
                      ? "text-[#67E8F9] underline underline-offset-[5px]"
                      : "text-[#0D6E82] underline underline-offset-[5px]"
                    : "opacity-80")
                }
                aria-current={pathname === l.href ? "page" : undefined}
              >
                {l.label}
              </Link>
            ))}
          </nav>
          <a
            href="#water-order"
            className={
              "inline-flex min-h-[36px] shrink-0 items-center justify-center whitespace-nowrap rounded-full px-3.5 text-[13px] font-semibold no-underline transition-colors min-[761px]:min-h-[42px] min-[761px]:px-5 min-[761px]:text-[14px] " +
              (overDark
                ? "bg-[#24B8CC] text-[#041322] hover:bg-[#67E8F9]"
                : "bg-[#071826] text-white hover:bg-[#0F3D5E]")
            }
            onClick={() => setOpen(false)}
          >
            Order Water
          </a>
          <button
            type="button"
            className="-ml-3 grid h-10 w-10 place-items-center rounded-full min-[901px]:hidden"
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
          className={
            "pointer-events-auto fixed inset-x-[var(--pad)] top-[76px] origin-top rounded-3xl border border-white/15 bg-[#061829]/95 p-6 text-white shadow-[0_30px_60px_-30px_rgba(0,0,0,.7)] backdrop-blur-xl transition-[opacity,transform] duration-300 min-[901px]:hidden " +
            (open ? "opacity-100" : "pointer-events-none -translate-y-2 opacity-0")
          }
          hidden={!open}
        >
          <nav aria-label="Mobile water navigation">
            <ul className="flex flex-col">
              {waterLinks.map((l) => (
                <li key={l.href} className="border-b border-white/10 last:border-0">
                  <Link href={l.href} className="block py-3.5 font-display text-2xl no-underline" onClick={() => setOpen(false)}>
                    {l.label}
                  </Link>
                </li>
              ))}
              <li>
                <a href="#water-order" className="block py-3.5 font-display text-2xl text-[#67E8F9] no-underline" onClick={() => setOpen(false)}>
                  Order Water
                </a>
              </li>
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
