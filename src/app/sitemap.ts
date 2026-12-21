import type { MetadataRoute } from "next";
import { siteUrl } from "@/config/site";

/* Add an entry for each page you create. */
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: siteUrl + "/", changeFrequency: "weekly", priority: 1 },
    { url: siteUrl + "/water", changeFrequency: "weekly", priority: 0.9 },
  ];
}
