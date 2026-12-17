import { site, siteUrl } from "@/config/site";

/** JSON-LD LocalBusiness structured data, built from the site config. */
export default function JsonLd() {
  const c = site.contact;
  const data = {
    "@context": "https://schema.org",
    "@type": ["LocalBusiness", site.seo.businessType],
    name: site.name,
    description: site.seo.description,
    url: siteUrl,
    logo: new URL("/icon-512.png", siteUrl).toString(),
    image: new URL(site.seo.ogImage, siteUrl).toString(),
    telephone: c.phone,
    email: c.email,
    address: {
      "@type": "PostalAddress",
      streetAddress: c.address.street,
      addressLocality: c.address.locality,
      addressRegion: c.address.region,
      postalCode: c.address.postalCode,
      addressCountry: c.address.country,
    },
    ...(c.geo ? { geo: { "@type": "GeoCoordinates", latitude: c.geo.lat, longitude: c.geo.lng } } : {}),
    ...(c.openingHours ? { openingHours: c.openingHours } : {}),
    sameAs: site.social.map((s) => s.href),
    areaServed: site.order.areas.filter((a) => a !== "Somewhere else").map((a) => ({ "@type": "Place", name: a })),
    currenciesAccepted: site.currency.code,
    makesOffer: site.products.items.map((p) => ({
      "@type": "Offer",
      price: p.price,
      priceCurrency: site.currency.code,
      availability: "https://schema.org/InStock",
      url: siteUrl + "/#products",
      itemOffered: {
        "@type": "Product",
        name: p.name,
        description: p.description,
        image: new URL(p.image.src, siteUrl).toString(),
        brand: { "@type": "Brand", name: site.name },
      },
    })),
  };
  return (
    <script
      type="application/ld+json"
      // escape "<" so the JSON can never close the script tag
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}
