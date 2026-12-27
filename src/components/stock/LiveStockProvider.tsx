"use client";

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { PRODUCT_SKU, type LiveItem, type LiveStock, type LiveZone } from "@/lib/live-stock";

type Ctx = {
  ready: boolean;
  items: LiveItem[];
  zones: LiveZone[];
  priceFor: (productId: string, fallback: number) => number;
  availableFor: (productId: string) => boolean;
  stockFor: (productId: string) => number | null;
};

const LiveStockContext = createContext<Ctx>({
  ready: false,
  items: [],
  zones: [],
  priceFor: (_id, fallback) => fallback,
  availableFor: () => true,
  stockFor: () => null,
});

export function LiveStockProvider({ children }: { children: ReactNode }) {
  const [stock, setStock] = useState<LiveStock | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/tenants/meadowlay-farm/stock", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((data: LiveStock | null) => {
        if (!cancelled && data?.items) setStock(data);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const value = useMemo<Ctx>(() => {
    const items = stock?.items ?? [];
    const zones = stock?.delivery_zones ?? [];
    const find = (productId: string) => {
      const sku = PRODUCT_SKU[productId] ?? productId;
      return items.find((item) => item.sku === sku);
    };
    return {
      ready: stock !== null,
      items,
      zones,
      priceFor: (productId, fallback) => find(productId)?.price_kes ?? fallback,
      availableFor: (productId) => {
        if (!stock) return true;
        const item = find(productId);
        return !!item && item.is_available;
      },
      stockFor: (productId) => find(productId)?.stock_qty ?? null,
    };
  }, [stock]);

  return <LiveStockContext.Provider value={value}>{children}</LiveStockContext.Provider>;
}

export function useLiveStock() {
  return useContext(LiveStockContext);
}
