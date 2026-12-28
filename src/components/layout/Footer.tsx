"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import FooterLink from "./FooterLink";
import { site, formatPrice, telLink, waLink } from "@/config/site";

export default function Footer() {
  const pathname = usePathname();
  if (pathname?.startsWith("/dispatch")) return null;
  if (pathname === "/water") {
    const waterItems = site.products.items.filter((p) => p.category === "water");
    return (
      <footer className="border-t border-[#0C355E] bg-[#0C355E] pb-24 pt-14 text-white sm:pb-12">
        <div className="wrap">
          <p className="mb-8 font-display text-[clamp(34px,6vw,76px)] font-light leading-[.96] tracking-[-.03em]">
            Kabudho <span className="text-[#93C5FD]">Springs</span>
          </p>
          <div className="grid grid-cols-1 gap-8 border-t border-white/15 pt-7 text-[14.5px] sm:grid-cols-2 min-[901px]:grid-cols-4">
            <div className="flex min-w-0 flex-col gap-2">
              <p className="label mb-1 text-[#93C5FD]">Bottle Sizes</p>
              {waterItems.map((p) => (
                <a key={p.id} href="#products" className="w-fit max-w-full leading-snug text-white/85 no-underline hover:text-white hover:underline hover:underline-offset-4">
                  {p.name.replace("Kabudho Springs ", "")} — {formatPrice(p.price)}
                </a>
              ))}
            </div>
            <div className="flex min-w-0 flex-col gap-2">
              <p className="label mb-1 text-[#93C5FD]">On This Page</p>
              <a href="#products" className="w-fit max-w-full leading-snug text-white/85 no-underline hover:text-white hover:underline hover:underline-offset-4">Products</a>
              <a href="#quality" className="w-fit max-w-full leading-snug text-white/85 no-underline hover:text-white hover:underline hover:underline-offset-4">Quality Assurance</a>
              <a href="#distribution" className="w-fit max-w-full leading-snug text-white/85 no-underline hover:text-white hover:underline hover:underline-offset-4">Wholesale &amp; Distribution</a>
              <a href="#water-order" className="w-fit max-w-full leading-snug text-white/85 no-underline hover:text-white hover:underline hover:underline-offset-4">Order Now</a>
            </div>
            <div className="flex min-w-0 flex-col gap-2">
              <p className="label mb-1 text-[#93C5FD]">Direct</p>
              <a href={telLink()} className="w-fit max-w-full leading-snug text-white/85 no-underline hover:text-white hover:underline">{site.contact.phone}</a>
              <a href={waLink("Hi Kabudho Springs, I'd like to order spring water.")} target="_blank" rel="noopener noreferrer" className="w-fit max-w-full leading-snug text-white/85 no-underline hover:text-white hover:underline">
                WhatsApp us
              </a>
              <Link href="/orders" className="w-fit max-w-full leading-snug text-white/85 no-underline hover:text-white hover:underline hover:underline-offset-4">
                Track My Orders
              </Link>
            </div>
            <div className="flex min-w-0 flex-col gap-2">
              <p className="label mb-1 text-[#93C5FD]">Part of {site.name}</p>
              <p className="text-[13.5px] leading-relaxed text-white/75">
                Drink the Calm. Natural highland spring water delivered on our Nairobi &amp; Kiambu routes.
              </p>
              <Link href="/admin" className="w-fit max-w-full leading-snug text-white/85 no-underline hover:text-white hover:underline hover:underline-offset-4">Owner Portal</Link>
              <Link href="/" className="mt-1 w-max text-white underline underline-offset-4 hover:text-[#93C5FD]">
                ← Visit {site.name}
              </Link>
            </div>
          </div>
          <p className="mt-9 text-[12px] text-white/55">© Kabudho Springs · {site.name}.</p>
        </div>
      </footer>
    );
  }

  const [first, ...rest] = site.name.split(" ");
  return (
    <footer className="bg-brown pb-24 pt-[clamp(56px,8vw,110px)] text-cream sm:pb-12">
      <div className="wrap">
        <p className="mb-[clamp(32px,5vw,72px)] font-display text-[clamp(56px,13.5vw,220px)] font-[360] leading-[.9] tracking-[-.04em]">
          {first} {rest.join(" ")}
        </p>
        <div className="grid grid-cols-1 gap-8 border-t border-line-cream pt-7 text-[15.5px] sm:grid-cols-2 min-[1101px]:grid-cols-4">
          <div className="flex min-w-0 flex-col gap-2">
            <p className="label mb-2 opacity-70">Order</p>
            {site.products.items.map((p) => (
              <FooterLink key={p.id} href={p.category === "water" ? "/water#water-order" : "#order"} className="w-fit max-w-full leading-snug no-underline hover:underline hover:underline-offset-4">{p.name}, {formatPrice(p.price)}</FooterLink>
            ))}
          </div>
          <div className="flex min-w-0 flex-col gap-2">
            <p className="label mb-2 opacity-70">Explore</p>
            {site.nav.map((l) => (
              <FooterLink key={l.href} href={l.href} className="w-fit max-w-full leading-snug no-underline hover:underline hover:underline-offset-4">{l.label}</FooterLink>
            ))}
            <FooterLink href="/orders" className="w-fit max-w-full leading-snug no-underline hover:underline hover:underline-offset-4">My Orders</FooterLink>
            <FooterLink href="/admin" className="w-fit max-w-full leading-snug no-underline hover:underline hover:underline-offset-4">Owner Portal</FooterLink>
          </div>
          <div className="flex min-w-0 flex-col gap-2">
            <p className="label mb-2 opacity-70">Say hello</p>
            <a href={"mailto:" + site.contact.email} className="[overflow-wrap:anywhere] no-underline hover:underline">{site.contact.email}</a>
            <a href={telLink()} className="no-underline hover:underline">{site.contact.phone}</a>
            <a href={waLink()} target="_blank" rel="noopener noreferrer" className="no-underline hover:underline">WhatsApp</a>
            <span>{[site.contact.address.street, site.contact.address.locality, site.contact.address.region].filter(Boolean).join(", ")}</span>
          </div>
          <div className="flex min-w-0 flex-col gap-2">
            <p className="label mb-2 opacity-70">Follow</p>
            {site.social.map((s) => (
              <a key={s.href} href={s.href} target="_blank" rel="noopener noreferrer" className="w-fit max-w-full leading-snug no-underline hover:underline hover:underline-offset-4">{s.label}</a>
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
