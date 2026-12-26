import { NextResponse } from "next/server";
import { createServiceSupabaseClient } from "@/lib/supabase/server";

interface CallbackMetadataItem {
  Name: string;
  Value?: string | number;
}

interface StkCallbackBody {
  Body?: {
    stkCallback?: {
      MerchantRequestID?: string;
      CheckoutRequestID?: string;
      ResultCode?: number;
      ResultDesc?: string;
      CallbackMetadata?: {
        Item?: CallbackMetadataItem[];
      };
    };
  };
}

export async function POST(req: Request) {
  let payload: StkCallbackBody;
  try {
    payload = (await req.json()) as StkCallbackBody;
  } catch {
    return NextResponse.json({ ResultCode: 0, ResultDesc: "Accepted" });
  }

  const cb = payload?.Body?.stkCallback;
  if (!cb?.CheckoutRequestID) {
    return NextResponse.json({ ResultCode: 0, ResultDesc: "Accepted" });
  }

  const service = createServiceSupabaseClient();
  if (!service) {
    return NextResponse.json({ ResultCode: 0, ResultDesc: "Accepted" });
  }

  const items = cb.CallbackMetadata?.Item ?? [];
  const meta = (name: string) => items.find((i) => i.Name === name)?.Value;
  const receipt = meta("MpesaReceiptNumber") ? String(meta("MpesaReceiptNumber")) : null;
  const amount = meta("Amount") != null ? Math.round(Number(meta("Amount"))) : null;
  const payerPhone = meta("PhoneNumber") ? String(meta("PhoneNumber")) : null;
  const resultCode = Number(cb.ResultCode);
  const succeeded = resultCode === 0;

  const { data: order } = await service
    .from("tenant_orders")
    .select("id, tenant_id")
    .eq("checkout_request_id", cb.CheckoutRequestID)
    .maybeSingle();

  let tenantId = order?.tenant_id ?? null;
  if (!tenantId) {
    const { data: initEvent } = await service
      .from("payment_events")
      .select("tenant_id")
      .eq("checkout_request_id", cb.CheckoutRequestID)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    tenantId = initEvent?.tenant_id ?? null;
  }

  if (tenantId) {
    await service.from("payment_events").insert({
      tenant_id: tenantId,
      order_id: order?.id ?? null,
      provider: "mpesa_daraja",
      event_type: succeeded ? "stk_callback_success" : "stk_callback_failed",
      mpesa_receipt_number: receipt,
      checkout_request_id: cb.CheckoutRequestID,
      amount_kes: amount,
      payer_phone: payerPhone,
      result_code: String(cb.ResultCode ?? ""),
      result_desc: cb.ResultDesc ?? null,
      raw_payload: payload,
    });
  }

  if (order) {
    if (succeeded) {
      await service
        .from("tenant_orders")
        .update({
          payment_status: "paid_verified",
          payment_verified_by: "daraja_callback",
          mpesa_receipt_number: receipt,
        })
        .eq("id", order.id);
    } else {
      await service
        .from("tenant_orders")
        .update({
          payment_status: "failed",
        })
        .eq("id", order.id)
        .neq("payment_status", "paid_verified");
    }
  }

  return NextResponse.json({ ResultCode: 0, ResultDesc: "Accepted" });
}
