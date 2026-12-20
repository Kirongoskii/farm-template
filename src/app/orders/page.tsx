import type { Metadata } from "next";
import { site } from "@/config/site";
import MyOrders from "@/components/orders/MyOrders";

export const metadata: Metadata = {
  title: { absolute: "My Orders · " + site.name },
  description: "Track your " + site.name + " orders with your Order ID and phone number.",
  robots: { index: false, follow: false, nocache: true },
};

/** /orders: buyer order tracker. Orders are looked up by Order ID + phone number only. */
export default function OrdersPage() {
  return (
    <div className="min-h-dvh bg-cream pb-[clamp(64px,8vw,120px)] pt-[clamp(110px,14vw,160px)] text-brown">
      <div className="wrap">
        <p className="label text-brown-soft">{site.name} · Order tracking</p>
        <h1 className="mt-3 font-display text-[clamp(40px,6vw,76px)] leading-[.95] tracking-[-.02em]">
          My <em className="font-light">orders.</em>
        </h1>
        <p className="mt-5 max-w-[60ch] text-[17px] text-brown-soft">
          Follow your orders from the moment we receive them until they reach your door. Orders you place on this device appear here automatically.
        </p>
        <MyOrders />
      </div>
    </div>
  );
}
