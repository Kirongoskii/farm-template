import type { MetadataRoute } from "next";
import { site } from "@/config/site";

/* Add an entry for each page you create. */
export default function sitemap(): MetadataRoute.Sitemap {
  return [{ url: site.url + "/", changeFrequency: "weekly", priority: 1 }];
}
