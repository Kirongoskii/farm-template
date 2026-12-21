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
  const solidNav = !onHome;
  const to = (href: string) => (href.startsWith("#") && !onHome ? "/" + href : href);

  useEffect(() => {
    const hero = document.getElementById("top");
    const on = () => setSolid(solidNav || !hero || window.scrollY > hero.offsetHeight - 90);
    on();
    window.addEventListener("scroll", on, { passive: true });
    window.addEventListener("resize", on);
    return () => { window.removeEventListener("scroll", on); window.removeEventListener("resize", on); };
  }, [solidNav]);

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
      <header className="pointer-events-none fixed inset-x-0 top-0 z-50 px-[var(--pad)] pt-2.5 text-[#0B2545]">
        <div
          data-nav-inner
          className="pointer-events-auto relative mx-auto flex h-14 max-w-[1400px] items-center gap-8 rounded-full border border-[#1CA9BC]/20 bg-white/82 pl-[22px] pr-2 shadow-[0_14px_34px_-22px_rgba(11,37,69,0.28)] backdrop-blur-xl"
        >
          <Link
            href="/water"
            className="mr-auto flex items-center gap-2.5 font-display text-[19px] font-medium tracking-[-.01em] text-[#0B2545] no-underline min-[761px]:text-[22px]"
            aria-label="Kabudho Springs, home"
            onClick={() => setOpen(false)}
          >
            <svg className="h-[19px] w-[15px] text-[#1CA9BC]" viewBox="0 0 24 30" aria-hidden="true">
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
                  (pathname === l.href ? "text-[#103A6E] underline underline-offset-[5px]" : "text-[#0B2545]/80")
                }
                aria-current={pathname === l.href ? "page" : undefined}
              >
                {l.label}
              </Link>
            ))}
          </nav>
          <a
            href="#water-order"
            className="inline-flex min-h-[36px] shrink-0 items-center justify-center whitespace-nowrap rounded-full bg-[#0B2545] px-3.5 text-[13px] font-semibold text-white no-underline transition-colors hover:bg-[#103A6E] min-[761px]:min-h-[42px] min-[761px]:px-5 min-[761px]:text-[14px]"
            onClick={() => setOpen(false)}
          >
            Order Water
          </a>
          <button
            type="button"
            className="-ml-4 grid h-10 w-10 place-items-center rounded-full text-[#0B2545] min-[901px]:hidden"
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
            "pointer-events-auto fixed inset-x-[var(--pad)] top-[76px] origin-top rounded-3xl border border-[#1CA9BC]/20 bg-[#F4FAFC] p-6 text-[#0B2545] shadow-[0_30px_60px_-30px_rgba(11,37,69,.38)] transition-[opacity,transform] duration-300 min-[901px]:hidden " +
            (open ? "opacity-100" : "pointer-events-none -translate-y-2 opacity-0")
          }
          hidden={!open}
        >
          <nav aria-label="Mobile water navigation">
            <ul className="flex flex-col">
              {waterLinks.map((l) => (
                <li key={l.href} className="border-b border-[#0B2545]/10 last:border-0">
                  <Link href={l.href} className="block py-3.5 font-display text-2xl no-underline" onClick={() => setOpen(false)}>
                    {l.label}
                  </Link>
                </li>
              ))}
              <li>
                <a href="#water-order" className="block py-3.5 font-display text-2xl text-[#103A6E] no-underline" onClick={() => setOpen(false)}>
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
