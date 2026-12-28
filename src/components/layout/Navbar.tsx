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
  const [scrollProgress, setScrollProgress] = useState(0);
  const pathname = usePathname();
  if (pathname?.startsWith("/dispatch")) return null;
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
    if (!onWater) return;
    let raf = 0;
    const update = () => {
      raf = 0;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      setScrollProgress(max > 0 ? Math.min(100, Math.max(0, (window.scrollY / max) * 100)) : 0);
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(update); };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      cancelAnimationFrame(raf);
    };
  }, [onWater]);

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
      { label: "Products", href: "#products" },
      { label: "Wholesale", href: "#distribution" },
      { label: "Track Order", href: "/orders" },
      { label: "Owner Portal", href: "/admin" },
    ];
    return (
      <header className="fixed inset-x-0 top-0 z-50 border-b border-[#DCE6F0] bg-[#FBFBF8]/95 text-[#0F172A] backdrop-blur-md">
        <div className="wrap flex h-16 items-center justify-between gap-4">
          <Link
            href="/water"
            className="font-display text-[20px] font-normal tracking-[-.015em] text-[#0C355E] no-underline min-[761px]:text-[22px]"
            aria-label="Kabudho Springs, home"
            onClick={() => setOpen(false)}
          >
            Kabudho <span className="text-[#1B6BB5]">Springs</span>
          </Link>

          <nav className="hidden items-center gap-6 text-[14px] font-normal min-[901px]:flex" aria-label="Water navigation">
            {waterLinks.map((l) => {
              const isHash = l.href.startsWith("#");
              const isActive = l.href === "/water";
              const cls =
                "no-underline transition-colors hover:text-[#1B6BB5] " +
                (isActive
                  ? "border-b border-[#1B6BB5] pb-0.5 font-medium text-[#0C355E]"
                  : "text-[#475569]");
              return isHash ? (
                <a key={l.href} href={l.href} className={cls}>
                  {l.label}
                </a>
              ) : (
                <Link
                  key={l.href}
                  href={l.href}
                  className={cls}
                  aria-current={isActive ? "page" : undefined}
                >
                  {l.label}
                </Link>
              );
            })}
            <a
              href="#water-order"
              className="inline-flex h-9 items-center justify-center rounded-full bg-[#0C355E] px-5 text-[13.5px] font-medium text-white no-underline transition-colors hover:bg-[#1B6BB5]"
              onClick={() => setOpen(false)}
            >
              Order Now
            </a>
          </nav>

          <div className="flex items-center gap-2.5 min-[901px]:hidden">
            <a
              href="#water-order"
              className="inline-flex h-9 items-center justify-center whitespace-nowrap rounded-full bg-[#0C355E] px-4 text-[13px] font-medium text-white no-underline"
              onClick={() => setOpen(false)}
            >
              Order Now
            </a>
            <button
              type="button"
              className="grid h-9 w-9 place-items-center text-[#0C355E]"
              aria-expanded={open}
              aria-controls="mobile-menu"
              aria-label={open ? "Close menu" : "Open menu"}
              onClick={() => setOpen((o) => !o)}
            >
              <span className="relative block h-3 w-5" aria-hidden="true">
                <span className={"absolute left-0 h-[1.5px] w-5 bg-current transition-transform duration-300 " + (open ? "top-1.5 rotate-45" : "top-0")} />
                <span className={"absolute left-0 h-[1.5px] w-5 bg-current transition-transform duration-300 " + (open ? "top-1.5 -rotate-45" : "top-2.5")} />
              </span>
            </button>
          </div>
        </div>

        {open && (
          <div id="mobile-menu" className="border-t border-[#DCE6F0] bg-white px-[var(--pad)] py-5 min-[901px]:hidden">
            <nav className="flex flex-col gap-3.5 text-[16px]" aria-label="Mobile water navigation">
              {waterLinks.map((l) =>
                l.href.startsWith("#") ? (
                  <a
                    key={l.href}
                    href={l.href}
                    onClick={() => setOpen(false)}
                    className="text-[#0C355E] no-underline hover:text-[#1B6BB5]"
                  >
                    {l.label}
                  </a>
                ) : (
                  <Link
                    key={l.href}
                    href={l.href}
                    onClick={() => setOpen(false)}
                    className="text-[#0C355E] no-underline hover:text-[#1B6BB5]"
                  >
                    {l.label}
                  </Link>
                )
              )}
            </nav>
          </div>
        )}
        <div
          aria-hidden="true"
          data-scroll-progress
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] bg-[#DCE6F0]/60"
        >
          <div
            className="h-full bg-[#1B6BB5] transition-[width] duration-150 ease-out"
            style={{ width: `${scrollProgress.toFixed(1)}%` }}
          />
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
        <nav className="hidden items-center gap-5 text-[14px] font-medium min-[1001px]:flex min-[1180px]:gap-[26px] min-[1180px]:text-[15px]" aria-label="Main">
          {site.nav.filter((l) => ["#products", "/water", "#story", "#delivery"].includes(l.href)).map((l) => (
            <Link key={l.href} href={to(l.href)} className="whitespace-nowrap no-underline opacity-90 hover:opacity-100 hover:underline hover:underline-offset-[5px]">{l.label}</Link>
          ))}
          <Link href="/orders" className={"whitespace-nowrap no-underline opacity-90 hover:opacity-100 hover:underline hover:underline-offset-[5px]" + (pathname === "/orders" ? " underline underline-offset-[5px]" : "")} aria-current={pathname === "/orders" ? "page" : undefined} data-nav-orders>My Orders</Link>
          <Link href="/admin" className={"whitespace-nowrap no-underline opacity-90 hover:opacity-100 hover:underline hover:underline-offset-[5px]" + (pathname === "/admin" ? " underline underline-offset-[5px]" : "")} aria-current={pathname === "/admin" ? "page" : undefined} data-nav-owner>Owner Portal</Link>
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
            <li className="border-t border-line">
              <Link href="/admin" className="block py-3.5 font-display text-2xl no-underline" onClick={() => setOpen(false)} data-nav-owner-mobile>Owner Portal</Link>
            </li>
          </ul>
        </nav>
      </div>
    </header>
  );
}
