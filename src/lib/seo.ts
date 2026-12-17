import type { Metadata } from "next";
import { site } from "@/config/site";

/** Page metadata from the site config (Metadata API). Pass overrides for extra pages. */
export function buildMetadata(over: { title?: string; description?: string; path?: string; image?: string } = {}): Metadata {
  const title = over.title ?? site.seo.title;
  const description = over.description ?? site.seo.description;
  const image = over.image ?? site.seo.ogImage;
  const path = over.path ?? "/";
  return {
    metadataBase: new URL(site.url),
    title: over.title ? { absolute: over.title + " | " + site.name } : { absolute: title },
    description,
    keywords: site.seo.keywords,
    applicationName: site.name,
    alternates: { canonical: path },
    openGraph: {
      type: "website",
      url: path,
      siteName: site.name,
      title,
      description,
      locale: site.locale,
      images: [{ url: image, width: 1200, height: 630, alt: site.name }],
    },
    twitter: { card: "summary_large_image", title, description, images: [image] },
    robots: { index: true, follow: true },
  };
}
