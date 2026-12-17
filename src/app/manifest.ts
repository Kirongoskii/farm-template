import type { MetadataRoute } from "next";
import { site } from "@/config/site";

/** Web app manifest (served at /manifest.webmanifest). Icons are the egg mark. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: site.name,
    short_name: site.shortName,
    description: site.seo.description,
    start_url: "/",
    display: "standalone",
    background_color: site.theme.colors.cream,
    theme_color: site.theme.colors.brown,
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml" },
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
