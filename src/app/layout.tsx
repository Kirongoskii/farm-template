import { Suspense } from "react";
import type { Metadata, Viewport } from "next";
import type { CSSProperties } from "react";
import { site, displayFont, bodyFont, monoFont } from "@/config/site";
import { buildMetadata } from "@/lib/seo";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import WhatsAppButton from "@/components/layout/WhatsAppButton";
import SmoothScroll from "@/components/layout/SmoothScroll";
import LiquidFilter from "@/components/layout/LiquidFilter";
import JsonLd from "@/components/seo/JsonLd";
import ChatWidget from "@/components/chat/ChatWidget";
import HideOnAdmin from "@/components/layout/HideOnAdmin";
import { LiveStockProvider } from "@/components/stock/LiveStockProvider";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import "./globals.css";

export const metadata: Metadata = buildMetadata();
export const viewport: Viewport = { themeColor: site.theme.colors.brown, width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: LayoutProps<"/">) {
  const col = site.theme.colors;
  const theme = {
    "--c-cream": col.cream,
    "--c-brown": col.brown,
    "--c-brown-soft": col.brownSoft,
    "--c-accent": col.accent,
    "--c-accent-hover": col.accentHover,
  } as CSSProperties;
  return (
    <html lang={site.locale.split("_")[0]} className={[displayFont.variable, bodyFont.variable, monoFont.variable].join(" ")} style={theme}>
      <body>
        <LiquidFilter />
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[100] focus:rounded-md focus:bg-brown focus:px-3.5 focus:py-2.5 focus:text-cream">
          Skip to content
        </a>
        {site.features.smoothScroll && <SmoothScroll />}
        <LiveStockProvider>
        <Suspense fallback={null}><Navbar /></Suspense>
        <main id="main">{children}</main>
        <Suspense fallback={null}><Footer /></Suspense>
        <Suspense fallback={null}><HideOnAdmin>
          {site.features.whatsappButton && <WhatsAppButton />}
          {site.features.chatbot && <ChatWidget />}
        </HideOnAdmin></Suspense>
        </LiveStockProvider>
        <JsonLd />
        {/* Vercel Web Analytics and Speed Insights (enable both in the Vercel project settings) */}
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}
