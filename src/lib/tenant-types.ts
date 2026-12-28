export type VerticalType = "farm" | "restaurant";
export type MemberRole = "owner" | "manager" | "staff";
export type OrderChannel = "web" | "whatsapp" | "phone" | "walkin";
export type PaymentStatus = "unpaid" | "stk_sent" | "paid_verified" | "failed" | "voided";
export type PaymentVerifiedBy = "daraja_callback" | "c2b_callback" | "manual_override";
export type TenantOrderStatus = "new" | "confirmed" | "packing" | "dispatched" | "delivered" | "cancelled";

export interface Tenant {
  id: string;
  slug: string;
  name: string;
  vertical_type: VerticalType;
  currency: string;
  timezone: string;
  whatsapp_number: string | null;
  mpesa_shortcode: string | null;
  mpesa_shortcode_type: "till" | "paybill" | null;
  owner_alert_email: string | null;
  daily_digest_hour: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface TenantMembership {
  id: string;
  tenant_id: string;
  user_id: string;
  role: MemberRole;
  display_name: string | null;
  tenant: Tenant;
}

export interface CatalogItem {
  id: string;
  tenant_id: string;
  sku: string;
  name: string;
  category: string;
  unit: string;
  price_kes: number;
  stock_qty: number | null;
  low_stock_level?: number | null;
  is_available: boolean;
  is_featured: boolean;
  sort_order: number;
  notes: string | null;
  updated_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface DeliveryZone {
  id: string;
  tenant_id: string;
  name: string;
  delivery_fee_kes: number;
  min_order_kes: number;
  eta_label: string;
  is_active: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface TenantOrderItem {
  sku?: string;
  name: string;
  qty: number;
  unit_price_kes: number;
}

export interface TenantOrder {
  id: string;
  tenant_id: string;
  order_code: string;
  channel: OrderChannel;
  customer_name: string;
  customer_phone: string;
  delivery_zone_id: string | null;
  delivery_address: string | null;
  items: TenantOrderItem[];
  subtotal_kes: number;
  delivery_fee_kes: number;
  total_kes: number;
  payment_status: PaymentStatus;
  payment_verified_by: PaymentVerifiedBy | null;
  payment_environment?: string | null;
  mpesa_receipt_number: string | null;
  checkout_request_id: string | null;
  order_status: TenantOrderStatus;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface PaymentEvent {
  id: string;
  tenant_id: string;
  order_id: string | null;
  provider: string;
  event_type: string;
  mpesa_receipt_number: string | null;
  checkout_request_id: string | null;
  amount_kes: number | null;
  payer_phone: string | null;
  shortcode: string | null;
  result_code: string | null;
  result_desc: string | null;
  created_at: string;
}

export const TENANT_ORDER_STATUSES: TenantOrderStatus[] = [
  "new",
  "confirmed",
  "packing",
  "dispatched",
  "delivered",
  "cancelled",
];

export const TENANT_ORDER_STATUS_LABELS: Record<TenantOrderStatus, string> = {
  new: "New",
  confirmed: "Confirmed",
  packing: "Packing",
  dispatched: "Dispatched",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  unpaid: "Awaiting Payment",
  stk_sent: "Prompt Sent",
  paid_verified: "Verified M-Pesa",
  failed: "Payment Failed",
  voided: "Voided",
};

export const VERTICAL_COPY: Record<
  VerticalType,
  {
    badge: string;
    stockHeading: string;
    stockSubtitle: string;
    addItemLabel: string;
    categoryPlaceholder: string;
  }
> = {
  farm: {
    badge: "Farm Operations",
    stockHeading: "Today’s Harvest & Water Stock",
    stockSubtitle: "Tap any item to mark it Available or Sold Out, or adjust today’s price and tray count in seconds.",
    addItemLabel: "Add Harvest Item",
    categoryPlaceholder: "e.g. Eggs, Spring Water, Vegetables",
  },
  restaurant: {
    badge: "Kitchen Operations",
    stockHeading: "Today’s Menu",
    stockSubtitle: "Tap any dish to toggle Available or Sold Out, or adjust today’s menu prices and portions in seconds.",
    addItemLabel: "Add Menu Dish",
    categoryPlaceholder: "e.g. Mains, Grill, Drinks",
  },
};

export function formatKes(amount: number): string {
  return `KSh ${Math.round(amount).toLocaleString("en-KE")}`;
}

export function formatEatTime(iso: string): string {
  try {
    return new Intl.DateTimeFormat("en-KE", {
      timeZone: "Africa/Nairobi",
      day: "numeric",
      month: "short",
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    }).format(new Date(iso)) + " EAT";
  } catch {
    return iso;
  }
}

export function getEatDateString(date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Nairobi",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}
