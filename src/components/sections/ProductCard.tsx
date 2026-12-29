"use client";
import Image from "next/image";
import { formatPrice, type Product } from "@/config/site";
import { Button } from "@/components/ui/Button";
import { selectProduct } from "@/lib/order-bus";
import { useLiveStock } from "@/components/stock/LiveStockProvider";
import { scrollToId } from "@/lib/scroll";

export default function ProductCard({ product }: { product: Product }) {
  const live = useLiveStock();
  const price = live.priceFor(product.id, product.price);
  const available = live.availableFor(product.id);
  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-brown/15 bg-white">
      <div className="relative aspect-[4/3] overflow-hidden bg-[#d8c9ad]">
        <Image
          src={product.image.src}
          alt={product.image.alt}
          fill
          sizes="(max-width: 760px) 100vw, (max-width: 1100px) 50vw, 33vw"
          className="object-cover transition-transform duration-700 ease-[var(--ease)] group-hover:scale-[1.04]"
        />
      </div>
      <div className="flex flex-1 flex-col gap-3 p-7">
        <div className="flex items-baseline justify-between gap-4">
          <h3 className="font-display text-[30px] font-[450] leading-none tracking-[-.02em] text-brown">
            {product.name}
          </h3>
          <p className="whitespace-nowrap font-display text-[26px] font-[500] text-brown">
            {formatPrice(price)}
          </p>
        </div>
        <p className="text-[15.5px] leading-relaxed text-brown-soft">{product.description}</p>
        <Button
          variant="dark"
          className="mt-auto w-full !py-3.5 !text-[15px]"
          disabled={!available}
          onClick={() => {
            if (!available) return;
            selectProduct({ productId: product.id });
            scrollToId("order");
          }}
        >
          {available ? "Order " + product.name.toLowerCase() : "Sold out today"}
        </Button>
      </div>
    </article>
  );
}
