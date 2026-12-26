import { NextResponse } from "next/server";
import { createAnonSupabaseClient } from "@/lib/supabase/server";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const mode = searchParams.get("hub.mode");
  const token = searchParams.get("hub.verify_token");
  const challenge = searchParams.get("hub.challenge");
  const expectedToken = process.env.WHATSAPP_VERIFY_TOKEN;

  if (!expectedToken) {
    return NextResponse.json(
      { error: "WhatsApp webhook verification token is not configured yet." },
      { status: 503 }
    );
  }

  if (mode === "subscribe" && token === expectedToken && challenge) {
    return new Response(challenge, {
      status: 200,
      headers: { "Content-Type": "text/plain" },
    });
  }

  return NextResponse.json({ error: "Verification failed." }, { status: 403 });
}

interface WhatsAppWebhookPayload {
  entry?: Array<{
    changes?: Array<{
      value?: {
        metadata?: { display_phone_number?: string; phone_number_id?: string };
        contacts?: Array<{ profile?: { name?: string }; wa_id?: string }>;
        messages?: Array<{
          id?: string;
          from?: string;
          timestamp?: string;
          type?: string;
          text?: { body?: string };
        }>;
      };
    }>;
  }>;
}

export async function POST(req: Request) {
  let payload: WhatsAppWebhookPayload;
  try {
    payload = (await req.json()) as WhatsAppWebhookPayload;
  } catch {
    return NextResponse.json({ ok: true });
  }

  const value = payload?.entry?.[0]?.changes?.[0]?.value;
  const message = value?.messages?.[0];
  if (!message) {
    return NextResponse.json({ ok: true, ignored: "status_or_empty" });
  }

  const displayPhone = value?.metadata?.display_phone_number?.replace(/\D/g, "") ?? "";
  const supabase = createAnonSupabaseClient();

  let tenantSlug = "meadowlay-farm";
  let liveStock: {
    tenant: Record<string, unknown>;
    items: Record<string, unknown>[];
    delivery_zones: Record<string, unknown>[];
  } | null = null;

  if (supabase) {
    const { data: tenants } = await supabase
      .from("tenants")
      .select("id, slug, name, vertical_type, currency, timezone, whatsapp_number")
      .eq("is_active", true);

    const matched =
      tenants?.find((t) => displayPhone && (t.whatsapp_number ?? "").replace(/\D/g, "").endsWith(displayPhone.slice(-9))) ??
      tenants?.find((t) => t.slug === "meadowlay-farm") ??
      tenants?.[0];

    if (matched) {
      tenantSlug = matched.slug;
      const [itemsRes, zonesRes] = await Promise.all([
        supabase
          .from("catalog_items")
          .select("sku, name, category, unit, price_kes, stock_qty, notes")
          .eq("tenant_id", matched.id)
          .eq("is_available", true)
          .order("sort_order", { ascending: true }),
        supabase
          .from("delivery_zones")
          .select("name, delivery_fee_kes, min_order_kes, eta_label")
          .eq("tenant_id", matched.id)
          .eq("is_active", true)
          .order("sort_order", { ascending: true }),
      ]);
      liveStock = {
        tenant: matched,
        items: itemsRes.data ?? [],
        delivery_zones: zonesRes.data ?? [],
      };
    }
  }

  const forwardUrl = process.env.HERMES_WEBHOOK_URL || process.env.N8N_WHATSAPP_WEBHOOK_URL;
  if (forwardUrl) {
    try {
      await fetch(forwardUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tenant_slug: tenantSlug,
          message: {
            id: message.id,
            from: message.from,
            type: message.type,
            text: message.text?.body ?? "",
            sender_name: value?.contacts?.[0]?.profile?.name ?? null,
            timestamp: message.timestamp,
          },
          live_stock: liveStock,
        }),
      });
    } catch {
      // Do not fail Meta webhook acknowledgement on downstream timeout.
    }
  }

  return NextResponse.json({
    ok: true,
    tenant_slug: tenantSlug,
    forwarded: Boolean(forwardUrl),
  });
}
