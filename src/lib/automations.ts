import { createServiceSupabaseClient } from "@/lib/supabase/server";
import { sendWebhook } from "@/lib/webhook";
import { MEADOWLAY_TENANT_ID } from "@/lib/mpesa";

export const AUTOMATION_KEYS = [
  "new_order_email",
  "daily_summary",
  "delivery_list",
  "low_stock",
  "reorder_reminder",
] as const;

export type AutomationKey = (typeof AUTOMATION_KEYS)[number];

export type AutomationSetting = {
  automation_key: AutomationKey;
  enabled: boolean;
  run_hour: number;
  weekdays: number[];
  recipient_email: string | null;
};

export const AUTOMATION_LABELS: Record<AutomationKey, string> = {
  new_order_email: "New order email alert",
  daily_summary: "Daily sales summary",
  delivery_list: "Delivery list",
  low_stock: "Low-stock alert",
  reorder_reminder: "Reorder reminders",
};

type OrderRow = {
  order_code: string;
  customer_name: string;
  customer_phone: string;
  customer_email: string | null;
  delivery_area: string | null;
  delivery_address: string | null;
  items: unknown;
  total_kes: number;
  payment_status: string;
  order_status: string;
  created_at: string;
};

function eatParts(date = new Date()) {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Africa/Nairobi",
    weekday: "short",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  const weekdayMap: Record<string, number> = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
  return {
    hour: Number(get("hour")),
    weekday: weekdayMap[get("weekday")] ?? 0,
    date: get("year") + "-" + get("month") + "-" + get("day"),
  };
}

function kes(n: number) {
  return "KSh " + Math.round(n).toLocaleString("en-KE");
}

function itemText(items: unknown) {
  if (!Array.isArray(items)) return "";
  return items
    .map((item) => {
      const row = item as { qty?: number; name?: string };
      return (row.qty ?? 1) + " x " + (row.name || "Item");
    })
    .join(", ");
}

function phoneKey(phone: string) {
  let digits = phone.replace(/\D/g, "");
  if (digits.startsWith("0")) digits = "254" + digits.slice(1);
  if (digits.length === 9) digits = "254" + digits;
  return digits;
}

async function loadOrders(tenantId: string) {
  const db = createServiceSupabaseClient();
  if (!db) return [];
  const { data } = await db
    .from("tenant_orders")
    .select("order_code, customer_name, customer_phone, customer_email, delivery_area, delivery_address, items, total_kes, payment_status, order_status, created_at")
    .eq("tenant_id", tenantId)
    .order("created_at", { ascending: false })
    .limit(1000);
  return (data ?? []) as OrderRow[];
}

export async function buildAutomationMessage(tenantId: string, key: AutomationKey): Promise<{ subject: string; body: string; skipped?: string }> {
  const db = createServiceSupabaseClient();
  if (!db) throw new Error("The business records are not available.");
  const today = eatParts().date;

  if (key === "new_order_email") {
    const orders = await loadOrders(tenantId);
    const latest = orders[0];
    if (!latest) return { subject: "Meadowlay Farm new order alert", body: "There are no orders yet.", skipped: "There are no orders to include." };
    return {
      subject: "Meadowlay Farm order alert check",
      body: [
        "This is a check of the new order email alert.",
        "Latest order: " + latest.order_code,
        "Customer: " + latest.customer_name,
        "Items: " + itemText(latest.items),
        "Total: " + kes(Number(latest.total_kes || 0)),
        "Owner Portal: https://farm-template-origin-technologies1.vercel.app/admin",
      ].join("\n"),
    };
  }

  if (key === "daily_summary") {
    const orders = (await loadOrders(tenantId)).filter((o) => eatParts(new Date(o.created_at)).date === today);
    const live = orders.filter((o) => o.order_status !== "cancelled");
    const paid = live.filter((o) => o.payment_status === "paid_verified");
    const sales = live.reduce((sum, o) => sum + Number(o.total_kes || 0), 0);
    const paidTotal = paid.reduce((sum, o) => sum + Number(o.total_kes || 0), 0);
    const { data: expenses } = await db.from("farm_expenses").select("amount_kes").eq("tenant_id", tenantId).eq("spent_on", today);
    const expenseTotal = (expenses ?? []).reduce((sum, row) => sum + Number(row.amount_kes || 0), 0);
    return {
      subject: "Meadowlay Farm daily sales summary " + today,
      body: [
        "Daily sales summary for " + today,
        "Orders today: " + orders.length,
        "Orders not cancelled: " + live.length,
        "Order value: " + kes(sales),
        "Confirmed payments: " + paid.length + " (" + kes(paidTotal) + ")",
        "Expenses recorded today: " + kes(expenseTotal),
        "Owner Portal: https://farm-template-origin-technologies1.vercel.app/admin",
      ].join("\n"),
    };
  }

  if (key === "delivery_list") {
    const orders = (await loadOrders(tenantId)).filter((o) => ["new", "confirmed", "preparing", "out_for_delivery"].includes(o.order_status));
    const byArea = new Map<string, OrderRow[]>();
    for (const order of orders) {
      const area = order.delivery_area || "Area not given";
      byArea.set(area, [...(byArea.get(area) ?? []), order]);
    }
    const lines = ["Delivery list for " + today, orders.length + " open order(s)", ""];
    for (const area of [...byArea.keys()].sort()) {
      lines.push(area);
      for (const order of byArea.get(area) ?? []) {
        lines.push("- " + order.order_code + " · " + order.customer_name + " · " + order.customer_phone + " · " + itemText(order.items) + " · " + kes(Number(order.total_kes || 0)));
        if (order.delivery_address) lines.push("  " + order.delivery_address);
      }
      lines.push("");
    }
    if (orders.length === 0) lines.push("No open orders to deliver.");
    return { subject: "Meadowlay Farm delivery list " + today, body: lines.join("\n") };
  }

  if (key === "low_stock") {
    const [{ data: products }, { data: supplies }] = await Promise.all([
      db.from("catalog_items").select("name, stock_qty, low_stock_level, unit").eq("tenant_id", tenantId),
      db.from("farm_supplies").select("name, quantity, low_stock_level, unit").eq("tenant_id", tenantId),
    ]);
    const lowProducts = (products ?? []).filter((p) => p.stock_qty != null && p.low_stock_level != null && Number(p.stock_qty) <= Number(p.low_stock_level));
    const lowSupplies = (supplies ?? []).filter((p) => p.low_stock_level != null && Number(p.quantity) <= Number(p.low_stock_level));
    const lines = ["Low-stock alert for " + today, ""];
    if (lowProducts.length === 0 && lowSupplies.length === 0) {
      lines.push("Nothing is at or below its low-stock level.");
      return { subject: "Meadowlay Farm low-stock alert " + today, body: lines.join("\n"), skipped: "Nothing is low." };
    }
    for (const p of lowProducts) lines.push("- " + p.name + ": " + p.stock_qty + " left (low at " + p.low_stock_level + ")");
    for (const p of lowSupplies) lines.push("- " + p.name + ": " + p.quantity + " " + (p.unit || "") + " left (low at " + p.low_stock_level + ")");
    return { subject: "Meadowlay Farm low-stock alert " + today, body: lines.join("\n") };
  }

  const { data: consent } = await db
    .from("customer_reminder_consent")
    .select("phone, customer_name")
    .eq("tenant_id", tenantId)
    .eq("consented", true);
  const allowed = new Map((consent ?? []).map((row) => [phoneKey(row.phone), row.customer_name as string | null]));
  const since = Date.now() - 14 * 24 * 60 * 60 * 1000;
  const recent = (await loadOrders(tenantId)).filter((o) => o.order_status !== "cancelled" && new Date(o.created_at).getTime() >= since);
  const seen = new Set<string>();
  const lines = [
    "Reorder reminder list for " + today,
    "These customers agreed to reorder reminders. This list is for you. Customers are not messaged automatically.",
    "",
  ];
  for (const order of recent) {
    const keyPhone = phoneKey(order.customer_phone || "");
    if (!keyPhone || !allowed.has(keyPhone) || seen.has(keyPhone)) continue;
    seen.add(keyPhone);
    lines.push("- " + (allowed.get(keyPhone) || order.customer_name) + " · " + order.customer_phone + " · last order " + order.order_code);
  }
  if (seen.size === 0) {
    lines.push("No customers who agreed to reminders ordered in the last 14 days.");
    return { subject: "Meadowlay Farm reorder reminder list " + today, body: lines.join("\n"), skipped: "No consenting customers to list." };
  }
  return { subject: "Meadowlay Farm reorder reminder list " + today, body: lines.join("\n") };
}

export async function recordRun(input: {
  tenantId: string;
  key: string;
  trigger: "manual" | "schedule" | "order";
  status: "success" | "failed" | "skipped";
  detail: string;
  recipient?: string | null;
}) {
  const db = createServiceSupabaseClient();
  if (!db) return;
  await db.from("tenant_automation_runs").insert({
    tenant_id: input.tenantId,
    automation_key: input.key,
    trigger_kind: input.trigger,
    status: input.status,
    detail: input.detail.slice(0, 500),
    recipient_email: input.recipient ?? null,
  });
}

export async function runAutomation(tenantId: string, key: AutomationKey, trigger: "manual" | "schedule") {
  const db = createServiceSupabaseClient();
  if (!db) return { ok: false, status: "failed" as const, detail: "The business records are not available." };
  const { data: setting } = await db
    .from("tenant_automation_settings")
    .select("enabled, recipient_email")
    .eq("tenant_id", tenantId)
    .eq("automation_key", key)
    .maybeSingle();
  const recipient = (setting?.recipient_email || "").trim();
  if (trigger === "schedule" && !setting?.enabled) {
    return { ok: true, status: "skipped" as const, detail: "This automation is switched off." };
  }
  if (!recipient || !recipient.includes("@")) {
    await recordRun({ tenantId, key, trigger, status: "failed", detail: "No email address is set for this automation.", recipient });
    return { ok: false, status: "failed" as const, detail: "No email address is set for this automation." };
  }
  try {
    const message = await buildAutomationMessage(tenantId, key);
    if (message.skipped && trigger === "schedule" && key !== "daily_summary" && key !== "delivery_list") {
      await recordRun({ tenantId, key, trigger, status: "skipped", detail: message.skipped, recipient });
      return { ok: true, status: "skipped" as const, detail: message.skipped };
    }
    const sent = await sendWebhook("automation.email", {
      automation: key,
      to: recipient,
      subject: message.subject,
      message: message.body,
    });
    if (!sent.sent) {
      const detail = "The email could not be handed to the mail sender.";
      await recordRun({ tenantId, key, trigger, status: "failed", detail, recipient });
      return { ok: false, status: "failed" as const, detail };
    }
    await recordRun({ tenantId, key, trigger, status: "success", detail: "Email sent to " + recipient + ".", recipient });
    return { ok: true, status: "success" as const, detail: "Email sent to " + recipient + "." };
  } catch (error) {
    const detail = error instanceof Error ? error.message : "The automation could not run.";
    await recordRun({ tenantId, key, trigger, status: "failed", detail, recipient });
    return { ok: false, status: "failed" as const, detail };
  }
}

export async function runDueAutomations() {
  const db = createServiceSupabaseClient();
  if (!db) return { ok: false, ran: [] as string[] };
  const now = eatParts();
  const { data: settings } = await db
    .from("tenant_automation_settings")
    .select("tenant_id, automation_key, enabled, run_hour, weekdays")
    .eq("tenant_id", MEADOWLAY_TENANT_ID)
    .eq("enabled", true);
  const ran: string[] = [];
  for (const setting of settings ?? []) {
    const key = setting.automation_key as AutomationKey;
    if (key === "new_order_email") continue;
    if (Number(setting.run_hour) !== now.hour) continue;
    const days = Array.isArray(setting.weekdays) ? setting.weekdays.map(Number) : [];
    if ((key === "delivery_list" || key === "reorder_reminder") && days.length > 0 && !days.includes(now.weekday)) continue;
    const start = now.date + "T00:00:00+03:00";
    const { data: existing } = await db
      .from("tenant_automation_runs")
      .select("id")
      .eq("tenant_id", setting.tenant_id)
      .eq("automation_key", key)
      .eq("trigger_kind", "schedule")
      .gte("created_at", start)
      .limit(1);
    if (existing && existing.length > 0) continue;
    const result = await runAutomation(setting.tenant_id, key, "schedule");
    ran.push(key + ":" + result.status);
  }
  return { ok: true, ran };
}

export async function newOrderAlertAllowed(tenantId: string): Promise<{ allowed: boolean; recipient: string | null }> {
  const db = createServiceSupabaseClient();
  if (!db) return { allowed: true, recipient: null };
  const { data } = await db
    .from("tenant_automation_settings")
    .select("enabled, recipient_email")
    .eq("tenant_id", tenantId)
    .eq("automation_key", "new_order_email")
    .maybeSingle();
  if (!data) return { allowed: true, recipient: null };
  return { allowed: data.enabled !== false, recipient: data.recipient_email };
}
