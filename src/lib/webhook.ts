/**
 * Signed automation webhooks for n8n (or any automation tool).
 *
 * Optional env vars (Vercel -> Settings -> Environment Variables):
 *  - AUTOMATION_WEBHOOK_URL: where events are POSTed (e.g. the n8n Production webhook URL).
 *  - AUTOMATION_WEBHOOK_SECRET: when set, each request carries X-Origin-Signature: sha256=<HMAC-SHA256 of the raw body>.
 *
 * Events: order.created, order.status_changed, webhook.test.
 * Sending never throws and is capped at ~4 s, so a slow or down webhook can never break an order or a status update.
 */
import { createHmac } from "node:crypto";
import { site, siteUrl } from "@/config/site";
import type { Order, OrderStatus } from "@/lib/orders";

export type WebhookEvent = "order.created" | "order.status_changed" | "webhook.test" | "automation.email";

export const webhookConfigured = () => !!process.env.AUTOMATION_WEBHOOK_URL;
export const webhookSigned = () => !!process.env.AUTOMATION_WEBHOOK_SECRET;
export const trackingUrl = () => siteUrl + "/orders";

const TIMEOUT_MS = 4000;

export function signPayload(body: string, secret: string): string {
  return "sha256=" + createHmac("sha256", secret).update(body, "utf8").digest("hex");
}

export type WebhookResult = { sent: boolean; status?: number; error?: string; signed: boolean };

/** POST one event. Never throws. */
export async function sendWebhook(event: WebhookEvent, data: Record<string, unknown>): Promise<WebhookResult> {
  const url = process.env.AUTOMATION_WEBHOOK_URL;
  const secret = process.env.AUTOMATION_WEBHOOK_SECRET;
  if (!url) return { sent: false, error: "AUTOMATION_WEBHOOK_URL is not set", signed: false };
  const body = JSON.stringify({ event, sentAt: new Date().toISOString(), siteName: site.name, trackingUrl: trackingUrl(), ...data });
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    "User-Agent": "Origin-Farm-Webhooks/1.0",
    "X-Origin-Event": event,
  };
  if (secret) headers["X-Origin-Signature"] = signPayload(body, secret);
  try {
    const r = await fetch(url, { method: "POST", headers, body, signal: AbortSignal.timeout(TIMEOUT_MS), cache: "no-store" });
    if (!r.ok) console.warn("[webhook]", event, "responded", r.status);
    return { sent: r.ok, status: r.status, signed: !!secret };
  } catch (e) {
    const msg = e instanceof Error ? e.name + ": " + e.message : String(e);
    console.warn("[webhook]", event, "failed:", msg);
    return { sent: false, error: msg, signed: !!secret };
  }
}

export const sendOrderCreated = (order: Order) =>
  sendWebhook("order.created", { order, trackingUrl: trackingUrl() });

export const sendOrderStatusChanged = (order: Order, previousStatus: OrderStatus, newStatus: OrderStatus) =>
  sendWebhook("order.status_changed", { previousStatus, newStatus, order, trackingUrl: trackingUrl() });
