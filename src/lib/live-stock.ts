export const STOREFRONT_TENANT = "meadowlay-farm";

export const PRODUCT_SKU: Record<string, string> = {
  "half-tray": "half-tray",
  tray: "full-tray",
  "full-tray": "full-tray",
  weekly: "weekly-tray",
  "weekly-tray": "weekly-tray",
  "water-500ml": "water-500ml",
  "water-5l": "water-5l",
  "water-18l": "water-18l",
};

export type LiveItem = {
  sku: string;
  name: string;
  price_kes: number;
  stock_qty: number | null;
  is_available: boolean;
};

export type LiveZone = {
  id: string;
  name: string;
  delivery_fee_kes: number;
  min_order_kes: number;
  eta_label: string;
};

export type LiveStock = {
  items: LiveItem[];
  delivery_zones: LiveZone[];
};
