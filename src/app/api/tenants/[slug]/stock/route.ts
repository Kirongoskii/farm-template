import { NextResponse } from "next/server";
import { createAnonSupabaseClient } from "@/lib/supabase/server";

export async function GET(
  _req: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const cleanSlug = slug.trim().toLowerCase();

  if (!cleanSlug || !/^[a-z0-9-]+$/.test(cleanSlug)) {
    return NextResponse.json({ error: "Invalid business identifier." }, { status: 400 });
  }

  const supabase = createAnonSupabaseClient();
  if (!supabase) {
    return NextResponse.json({ error: "Storefront database is not configured." }, { status: 503 });
  }

  const { data: tenant, error: tenantError } = await supabase
    .from("tenants")
    .select("id, slug, name, vertical_type, currency, timezone, whatsapp_number, is_active")
    .eq("slug", cleanSlug)
    .eq("is_active", true)
    .maybeSingle();

  if (tenantError) {
    return NextResponse.json({ error: "Unable to load business profile." }, { status: 500 });
  }
  if (!tenant) {
    return NextResponse.json({ error: "Business not found." }, { status: 404 });
  }

  const [itemsRes, zonesRes] = await Promise.all([
    supabase
      .from("catalog_items")
      .select("id, sku, name, category, unit, price_kes, stock_qty, is_available, is_featured, sort_order, notes, updated_at")
      .eq("tenant_id", tenant.id)
      .eq("is_available", true)
      .order("sort_order", { ascending: true })
      .order("name", { ascending: true }),
    supabase
      .from("delivery_zones")
      .select("id, name, delivery_fee_kes, min_order_kes, eta_label, sort_order")
      .eq("tenant_id", tenant.id)
      .eq("is_active", true)
      .order("sort_order", { ascending: true })
      .order("name", { ascending: true }),
  ]);

  if (itemsRes.error || zonesRes.error) {
    return NextResponse.json({ error: "Unable to load live stock right now." }, { status: 500 });
  }

  const items = itemsRes.data ?? [];
  const deliveryZones = zonesRes.data ?? [];
  const lastUpdated = items.reduce<string | null>((latest, item) => {
    if (!item.updated_at) return latest;
    return !latest || item.updated_at > latest ? item.updated_at : latest;
  }, null);

  return NextResponse.json(
    {
      tenant: {
        id: tenant.id,
        slug: tenant.slug,
        name: tenant.name,
        vertical_type: tenant.vertical_type,
        currency: tenant.currency,
        timezone: tenant.timezone,
        whatsapp_number: tenant.whatsapp_number,
      },
      items,
      delivery_zones: deliveryZones,
      updated_at: lastUpdated,
    },
    {
      status: 200,
      headers: {
        "Cache-Control": "public, s-maxage=30, stale-while-revalidate=60",
      },
    }
  );
}
