import type { Metadata } from "next";
import { site } from "@/config/site";
import WaterPageClient from "@/components/water/WaterPageClient";

export const metadata: Metadata = {
  title: "Kabudho Springs — Drink the Calm | " + site.name,
  description:
    "Order Kabudho Springs natural highland spring water (500 ml case of 12, 5 L handle bottle, and 18 L dispenser) with Wednesday & Saturday Nairobi delivery.",
};

export default function WaterPage() {
  return <WaterPageClient />;
}
