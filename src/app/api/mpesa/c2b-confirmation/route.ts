import { NextResponse } from "next/server";
import { createServiceSupabaseClient } from "@/lib/supabase/server";

interface C2BPayload {
  TransactionType?: string;
  TransID?: string;
  TransTime?: string;
  TransAmount?: string | number;
  BusinessShortCode?: string;
  BillRefNumber?: string;
  MSISDN?: string;
  FirstName?: string;
  LastName?: string;
}

export async function POST(req: Request) {
  let payload: C2BPayload;
  try {
    payload = (await req.json()) as C2BPayload;
  } catch {
    return NextResponse.json({ ResultCode: 0, ResultDesc: "Accepted" });
  }

  const service = createServiceSupabaseClient();
  if (!service) {
    return NextResponse.json({ ResultCode: 0, ResultDesc: "Accepted" });
  }

  const shortcode = payload.BusinessShortCode ? String(payload.BusinessShortCode).trim() : null;
  const billRef = payload.BillRefNumber ? String(payload.BillRefNumber).trim() : null;
  const transId = payload.TransID ? String(payload.TransID).trim() : null;
  const amount = payload.TransAmount != null ? Math.round(Number(payload.TransAmount)) : null;

  let tenantId: string | null = null;
  if (shortcode) {
    const { data: tenant } = await service
      .from("tenants")
      .select("id")
      .eq("mpesa_shortcode", shortcode)
      .maybeSingle();
    tenantId = tenant?.id ?? null;
  }

  let matchedOrder: { id: string; tenant_id: string } | null = null;
  if (billRef) {
    const query = service
      .from("tenant_orders")
      .select("id, tenant_id")
      .ilike("order_code", billRef);
    const { data: ord } = tenantId
      ? await query.eq("tenant_id", tenantId).maybeSingle()
      : await query.maybeSingle();
    if (ord) {
      matchedOrder = ord;
      tenantId = tenantId ?? ord.tenant_id;
    }
  }

  if (!tenantId) {
    const { data: fallbackTenant } = await service
      .from("tenants")
      .select("id")
      .eq("slug", "meadowlay-farm")
      .maybeSingle();
    tenantId = fallbackTenant?.id ?? null;
  }

  if (tenantId) {
    await service.from("payment_events").insert({
      tenant_id: tenantId,
      order_id: matchedOrder?.id ?? null,
      provider: "mpesa_daraja",
      event_type: "c2b_confirmation",
      mpesa_receipt_number: transId,
      amount_kes: amount,
      payer_phone: payload.MSISDN ?? null,
      shortcode,
      result_code: "0",
      result_desc: matchedOrder ? `Matched order ${billRef}` : "Unmatched C2B Till/Paybill payment",
      raw_payload: payload,
    });
  }

  if (matchedOrder && transId) {
    await service
      .from("tenant_orders")
      .update({
        payment_status: "paid_verified",
        payment_verified_by: "c2b_callback",
        mpesa_receipt_number: transId,
      })
      .eq("id", matchedOrder.id);
  }

  return NextResponse.json({ ResultCode: 0, ResultDesc: "Accepted" });
}
