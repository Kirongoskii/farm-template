import FooterLink from "./FooterLink";
import { site, formatPrice, telLink, waLink } from "@/config/site";

export default function Footer() {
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
              <FooterLink key={p.id} href="#order" className="w-max no-underline hover:underline hover:underline-offset-4">{p.name}, {formatPrice(p.price)}</FooterLink>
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
