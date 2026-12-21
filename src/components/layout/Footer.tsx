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
      <footer className="bg-[#0B2545] pb-10 pt-[clamp(52px,7vw,96px)] text-[#F4FAFC]">
        <div className="wrap">
          <p className="mb-[clamp(28px,4vw,56px)] font-display text-[clamp(44px,9.5vw,138px)] font-[360] leading-[.92] tracking-[-.035em]">
            Kabudho <em className="font-light text-[#5DD2E3]">Springs</em>
          </p>
          <div className="grid grid-cols-2 gap-[var(--gap)] border-t border-white/15 pt-7 text-[15px] min-[901px]:grid-cols-4">
            <div className="flex flex-col gap-2">
              <p className="label mb-2 text-[#8CD9E8]">Spring Water</p>
              {waterItems.map((p) => (
                <a key={p.id} href="#water-order" className="w-max text-[#E6F4F8]/90 no-underline hover:text-white hover:underline hover:underline-offset-4">
                  {p.name.replace("Kabudho Springs ", "")} · {formatPrice(p.price)}
                </a>
              ))}
            </div>
            <div className="flex flex-col gap-2">
              <p className="label mb-2 text-[#8CD9E8]">Explore</p>
              <Link href="/" className="w-max text-[#E6F4F8]/90 no-underline hover:text-white hover:underline hover:underline-offset-4">
                {site.name} (Home)
              </Link>
              <Link href="/orders" className="w-max text-[#E6F4F8]/90 no-underline hover:text-white hover:underline hover:underline-offset-4">
                Track My Orders
              </Link>
              <a href="#water-order" className="w-max text-[#E6F4F8]/90 no-underline hover:text-white hover:underline hover:underline-offset-4">
                Order Water
              </a>
            </div>
            <div className="flex flex-col gap-2">
              <p className="label mb-2 text-[#8CD9E8]">Delivery &amp; Contact</p>
              <a href={telLink()} className="text-[#E6F4F8]/90 no-underline hover:text-white hover:underline">{site.contact.phone}</a>
              <a href={waLink("Hi Kabudho Springs, I'd like to order spring water.")} target="_blank" rel="noopener noreferrer" className="text-[#E6F4F8]/90 no-underline hover:text-white hover:underline">
                WhatsApp Orders
              </a>
              <span className="text-[#E6F4F8]/75">{site.contact.hours}</span>
            </div>
            <div className="flex flex-col gap-2">
              <p className="label mb-2 text-[#8CD9E8]">Tagline</p>
              <p className="font-mono text-[13px] tracking-[.12em] text-[#5DD2E3]">DRINK THE CALM</p>
              <p className="text-[14px] leading-relaxed text-[#E6F4F8]/75">
                Delivered across Nairobi alongside {site.name}&rsquo;s Wednesday &amp; Saturday farm routes.
              </p>
            </div>
          </div>
          <p className="mt-10 text-[12.5px] leading-relaxed text-[#E6F4F8]/55">
            © Kabudho Springs · Delivered with {site.name}.
          </p>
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
