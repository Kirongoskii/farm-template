import Link from "next/link";
import { site, telLink, waLink } from "@/config/site";
import { Section, SectionHeading } from "@/components/ui/Section";
import { ButtonLink } from "@/components/ui/Button";
import OrderForm from "./OrderForm";

/** Order / contact section: the enquiry form plus direct contact options. */
export default function OrderSection() {
  const o = site.order, c = site.contact;
  return (
    <Section id="order" tone="accent" aria-labelledby="order-title">
      <div className="grid gap-x-[var(--gap)] gap-y-10 min-[1001px]:grid-cols-12">
        <div className="min-[1001px]:col-span-4">
          <SectionHeading id="order-title" label={o.label} title={o.title} titleEm={o.titleEm} intro={o.intro} className="!mb-8" />
          <div className="flex flex-col gap-3 text-[15.5px]">
            <ButtonLink href={waLink()} variant="outline" className="w-max" data-wa-instead-side>Or order on WhatsApp instead</ButtonLink>
            <Link href="/orders" className="w-max no-underline hover:underline" data-track-side>Track my orders</Link>
            <a href={telLink()} className="w-max no-underline hover:underline">Call {c.phone}</a>
            <a href={"mailto:" + c.email} className="w-max break-all no-underline hover:underline">{c.email}</a>
            <p className="label mt-3 text-brown-soft">{c.hours}</p>
          </div>
        </div>
        <div className="min-[1001px]:col-span-7 min-[1001px]:col-start-6">
          <OrderForm />
        </div>
      </div>
    </Section>
  );
}
