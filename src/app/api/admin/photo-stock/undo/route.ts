import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export async function POST(req: Request) {
  const supabase = await createServerSupabaseClient();
  if (!supabase) return NextResponse.json({ error: "The stock board is not available yet." }, { status: 503 });

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Please sign in to undo a stock update." }, { status: 401 });

  let body: { tenant_id?: string; batch_id?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "That undo could not be read." }, { status: 400 });
  }
  if (!body.tenant_id || !body.batch_id) {
    return NextResponse.json({ error: "That stock update could not be found." }, { status: 400 });
  }

  const { data, error } = await supabase.rpc("undo_stock_photo_batch", {
    p_tenant_id: body.tenant_id,
    p_batch_id: body.batch_id,
  });
  if (error) return NextResponse.json({ error: "The stock update could not be undone." }, { status: 500 });
  const result = (data ?? {}) as { ok?: boolean; error?: string };
  if (!result.ok) return NextResponse.json({ error: result.error || "The stock update could not be undone." }, { status: 400 });
  return NextResponse.json(result, { headers: { "Cache-Control": "no-store" } });
}
