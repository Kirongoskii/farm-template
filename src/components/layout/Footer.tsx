"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import FooterLink from "./FooterLink";
import { site, formatPrice, telLink, waLink } from "@/config/site";

export default function Footer() {
  const pathname = usePathname();
  if (pathname === "/water") {
    const waterItems = site.products.items.filter((p) => p.category === "water");
    return (
      <footer className="border-t border-[#14181D]/10 bg-[#14181D] pb-10 pt-16 text-[#F8F7F4]">
        <div className="wrap">
          <p className="mb-10 font-display text-[clamp(38px,7vw,92px)] font-light leading-[.96] tracking-[-.03em]">
            Kabudho <em>Springs</em>
          </p>
          <div className="grid grid-cols-2 gap-8 border-t border-white/12 pt-8 text-[14.5px] min-[901px]:grid-cols-4">
            <div className="flex flex-col gap-2">
              <p className="label mb-1 text-white/50">Formats</p>
              {waterItems.map((p) => (
                <a key={p.id} href="#water-order" className="w-max text-white/80 no-underline hover:text-white hover:underline hover:underline-offset-4">
                  {p.name.replace("Kabudho Springs ", "")} — {formatPrice(p.price)}
                </a>
              ))}
            </div>
            <div className="flex flex-col gap-2">
              <p className="label mb-1 text-white/50">Pages</p>
              <Link href="/" className="w-max text-white/80 no-underline hover:text-white hover:underline hover:underline-offset-4">
                {site.name}
              </Link>
              <Link href="/orders" className="w-max text-white/80 no-underline hover:text-white hover:underline hover:underline-offset-4">
                Track My Orders
              </Link>
              <a href="#water-order" className="w-max text-white/80 no-underline hover:text-white hover:underline hover:underline-offset-4">
                Order Water
              </a>
            </div>
            <div className="flex flex-col gap-2">
              <p className="label mb-1 text-white/50">Contact</p>
              <a href={telLink()} className="text-white/80 no-underline hover:text-white hover:underline">{site.contact.phone}</a>
              <a href={waLink("Hi Kabudho Springs, I'd like to order spring water.")} target="_blank" rel="noopener noreferrer" className="text-white/80 no-underline hover:text-white hover:underline">
                WhatsApp
              </a>
              <span className="text-white/60">{site.contact.hours}</span>
            </div>
            <div className="flex flex-col gap-2">
              <p className="label mb-1 text-white/50">Provenance</p>
              <p className="text-white/80">Drink the Calm.</p>
              <p className="text-[13.5px] leading-relaxed text-white/55">
                Highland natural spring water delivered across Nairobi alongside {site.name}.
              </p>
            </div>
          </div>
          <p className="mt-10 text-[12px] text-white/45">© Kabudho Springs · {site.name}.</p>
        </div>
      </footer>
    );
  }

  const [first, ...rest] = site.name.split(" ");
  return (
    <footer className="bg-brown pb-9 pt-[clamp(56px,8vw,110px)] text-cream">
      <div className="wrap">
        <p className="mb-[clamp(32px,5vw,72px)] font-display text-[clamp(56px,13.5vw,220px)] font-[360] leading-[.9] tracking-[-.04em]">
          {first} {rest.length > 0 && <em className="font-light">{rest.join(" ")}</em>}
        </p>
        <div className="grid grid-cols-2 gap-[var(--gap)] border-t border-line-cream pt-7 text-[15.5px] min-[1101px]:grid-cols-4">
          <div className="flex flex-col gap-2">
            <p className="label mb-2 opacity-70">Order</p>
            {site.products.items.map((p) => (
              <FooterLink key={p.id} href={p.category === "water" ? "/water#water-order" : "#order"} className="w-max no-underline hover:underline hover:underline-offset-4">{p.name}, {formatPrice(p.price)}</FooterLink>
            ))}
          </div>
          <div className="flex flex-col gap-2">
            <p className="label mb-2 opacity-70">Explore</p>
            {site.nav.map((l) => (
              <FooterLink key={l.href} href={l.href} className="w-max no-underline hover:underline hover:underline-offset-4">{l.label}</FooterLink>
            ))}
            <FooterLink href="/orders" className="w-max no-underline hover:underline hover:underline-offset-4">My Orders</FooterLink>
          </div>
          <div className="flex flex-col gap-2">
            <p className="label mb-2 opacity-70">Say hello</p>
            <a href={"mailto:" + site.contact.email} className="[overflow-wrap:anywhere] no-underline hover:underline">{site.contact.email}</a>
            <a href={telLink()} className="no-underline hover:underline">{site.contact.phone}</a>
            <a href={waLink()} target="_blank" rel="noopener noreferrer" className="no-underline hover:underline">WhatsApp</a>
            <span>{[site.contact.address.street, site.contact.address.locality, site.contact.address.region].filter(Boolean).join(", ")}</span>
          </div>
          <div className="flex flex-col gap-2">
            <p className="label mb-2 opacity-70">Follow</p>
            {site.social.map((s) => (
              <a key={s.href} href={s.href} target="_blank" rel="noopener noreferrer" className="w-max no-underline hover:underline hover:underline-offset-4">{s.label}</a>
            ))}
          </div>
        </div>
        <p className="mt-[clamp(36px,5vw,64px)] max-w-[92ch] text-[12.5px] leading-relaxed text-cream/60">
          © {site.name}. {site.footer.note} {site.footer.credits}
        </p>
      </div>
    </footer>
  );
}
