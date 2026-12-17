import type { Metadata } from "next";
import { site, siteUrl } from "@/config/site";

/** Page metadata from the site config (Metadata API). Pass overrides for extra pages. */
export function buildMetadata(over: { title?: string; description?: string; path?: string; image?: string } = {}): Metadata {
  const title = over.title ?? site.seo.title;
  const description = over.description ?? site.seo.description;
  const image = over.image ?? site.seo.ogImage;
  const path = over.path ?? "/";
  const imageAlt = site.seo.ogImageAlt ?? site.name + ": " + site.tagline;
  return {
    metadataBase: new URL(siteUrl),
    title: over.title ? { absolute: over.title + " | " + site.name } : { absolute: title },
    description,
    keywords: site.seo.keywords,
    applicationName: site.name,
    authors: [{ name: site.name, url: siteUrl }],
    creator: site.name,
    publisher: site.name,
    category: "food",
    alternates: { canonical: path },
    openGraph: {
      type: "website",
      url: path,
      siteName: site.name,
      title,
      description,
      locale: site.locale,
      countryName: "Kenya",
      images: [{ url: image, secureUrl: new URL(image, siteUrl).toString(), type: "image/jpeg", width: 1200, height: 630, alt: imageAlt }],
    },
    twitter: { card: "summary_large_image", title, description, images: [{ url: image, alt: imageAlt }] },
    robots: {
      index: true,
      follow: true,
      googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1, "max-video-preview": -1 },
    },
    formatDetection: { telephone: true, email: true, address: true },
  };
}
