import type { Metadata } from "next";
import { site, siteUrl } from "@/config/site";
import WaterPageClient from "@/components/water/WaterPageClient";

const title = "Kabudho Springs — Natural Highland Spring Water | " + site.name;
const description =
  "Pure Kenyan highland spring water bottled at source. Shop 500 ml cases (Classic & Sports cap), 5 L family bottles, and 18 L office dispensers, or apply to become a wholesale distributor.";

export const metadata: Metadata = {
  title,
  description,
  keywords: [
    "Kabudho Springs",
    "bottled drinking water Kenya",
    "Nairobi spring water delivery",
    "18L dispenser water Nairobi",
    "500ml bottled water wholesale Kenya",
    "5L spring water",
  ],
  alternates: { canonical: siteUrl + "/water" },
  openGraph: {
    title,
    description,
    url: siteUrl + "/water",
    siteName: "Kabudho Springs · " + site.name,
    locale: site.locale,
    type: "website",
    images: [{ url: siteUrl + "/water/kabudho-500ml-classic.webp", width: 960, height: 1200, alt: "Kabudho Springs Natural Highland Spring Water" }],
  },
};

export default function WaterPage() {
  return <WaterPageClient />;
}
