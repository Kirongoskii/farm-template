import { createServiceSupabaseClient } from "@/lib/supabase/server";

export const MEADOWLAY_TENANT_ID = "6bc02fa0-07e0-4507-bb49-64a6e586df7f";
export const MEADOWLAY_SLUG = "meadowlay-farm";

export const DARAJA_REQUIRED = [
  "DARAJA_CONSUMER_KEY",
  "DARAJA_CONSUMER_SECRET",
  "DARAJA_SHORTCODE",
  "DARAJA_PASSKEY",
  "DARAJA_CALLBACK_URL",
] as const;

export function missingDarajaEnv(): string[] {
  return DARAJA_REQUIRED.filter((key) => !process.env[key]);
}

export function sandboxOnly(): boolean {
  return (process.env.DARAJA_ENV ?? "sandbox") === "sandbox";
}

export function darajaBaseUrl(): string {
  return "https://sandbox.safaricom.co.ke";
}

export function normalizeKenyaPhone(input: string): string | null {
  const digits = input.replace(/\D/g, "");
  if (digits.startsWith("254") && digits.length === 12) return digits;
  if (digits.startsWith("0") && digits.length === 10) return "254" + digits.slice(1);
  if ((digits.startsWith("7") || digits.startsWith("1")) && digits.length === 9) return "254" + digits;
  return null;
}

export function phoneKey(phone: string): string {
  const digits = String(phone ?? "").replace(/\D/g, "");
  return digits.length >= 9 ? digits.slice(-9) : digits;
}

export function phonesMatch(a: string, b: string): boolean {
  const ka = phoneKey(a);
  const kb = phoneKey(b);
  return ka.length >= 9 && ka === kb;
}

export function darajaTimestamp(): string {
  const eat = new Date(Date.now() + 3 * 60 * 60 * 1000);
  const pad = (n: number) => String(n).padStart(2, "0");
  return (
    eat.getUTCFullYear() +
    pad(eat.getUTCMonth() + 1) +
    pad(eat.getUTCDate()) +
    pad(eat.getUTCHours()) +
    pad(eat.getUTCMinutes()) +
    pad(eat.getUTCSeconds())
  );
}

export async function darajaAccessToken(): Promise<string | null> {
  const authHeader = Buffer.from(
    `${process.env.DARAJA_CONSUMER_KEY}:${process.env.DARAJA_CONSUMER_SECRET}`
  ).toString("base64");
  const tokenRes = await fetch(
    `${darajaBaseUrl()}/oauth/v1/generate?grant_type=client_credentials`,
    { headers: { Authorization: `Basic ${authHeader}` }, cache: "no-store" }
  );
  if (!tokenRes.ok) return null;
  const tokenJson = (await tokenRes.json()) as { access_token?: string };
  return tokenJson.access_token ?? null;
}

export function darajaPassword(timestamp: string): string {
  return Buffer.from(
    `${process.env.DARAJA_SHORTCODE}${process.env.DARAJA_PASSKEY}${timestamp}`
  ).toString("base64");
}

export type StoredOrder = {
  id: string;
  tenant_id: string;
  order_code: string;
  customer_phone: string;
  total_kes: number;
  payment_status: string;
  checkout_request_id: string | null;
  mpesa_receipt_number: string | null;
  order_status: string;
  payment_environment: string | null;
};

export async function loadMeadowlayOrder(orderCode: string): Promise<StoredOrder | null> {
  const clean = orderCode.trim();
  if (!/^[A-Za-z0-9_-]{3,40}$/.test(clean)) return null;
  const service = createServiceSupabaseClient();
  if (!service) return null;
  const { data } = await service
    .from("tenant_orders")
    .select("id, tenant_id, order_code, customer_phone, total_kes, payment_status, checkout_request_id, mpesa_receipt_number, order_status, payment_environment")
    .eq("tenant_id", MEADOWLAY_TENANT_ID)
    .eq("order_code", clean.toUpperCase())
    .maybeSingle();
  return (data as StoredOrder | null) ?? null;
}

export function publicPaymentState(status: string): "pending" | "successful" | "failed" | "unpaid" {
  if (status === "paid_verified") return "successful";
  if (status === "failed") return "failed";
  if (status === "stk_sent") return "pending";
  return "unpaid";
}
