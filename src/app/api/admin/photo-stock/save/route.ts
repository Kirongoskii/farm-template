import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export async function POST(req: Request) {
  const supabase = await createServerSupabaseClient();
  if (!supabase) return NextResponse.json({ error: "The stock board is not available yet." }, { status: 503 });

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Please sign in to save stock." }, { status: 401 });

  let body: {
    tenant_id?: string;
    request_id?: string;
    mode?: string;
    items?: { id?: string; quantity?: number; expected_stock?: number | null }[];
  };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "The stock update could not be read." }, { status: 400 });
  }

  const tenantId = typeof body.tenant_id === "string" ? body.tenant_id : "";
  const requestId = typeof body.request_id === "string" ? body.request_id : "";
  const mode = body.mode === "add" || body.mode === "replace" ? body.mode : "";
  if (!tenantId || !requestId || !mode || !Array.isArray(body.items)) {
    return NextResponse.json({ error: "Review the products before saving." }, { status: 400 });
  }

  const items = body.items.map((item) => ({
    id: item.id,
    quantity: item.quantity,
    expected_stock: item.expected_stock ?? null,
    expected_null: item.expected_stock == null,
  }));

  const { data, error } = await supabase.rpc("apply_stock_photo_batch", {
    p_tenant_id: tenantId,
    p_request_id: requestId,
    p_mode: mode,
    p_items: items,
  });
  if (error) {
    return NextResponse.json({ error: "Stock could not be saved. Please try again." }, { status: 500 });
  }
  const result = (data ?? {}) as { ok?: boolean; conflict?: boolean; error?: string };
  if (!result.ok) {
    return NextResponse.json({ error: result.error || "Stock could not be saved." }, { status: result.conflict ? 409 : 400 });
  }
  return NextResponse.json(result, { headers: { "Cache-Control": "no-store" } });
}
