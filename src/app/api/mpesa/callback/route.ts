import { NextResponse } from "next/server";
import { createServiceSupabaseClient } from "@/lib/supabase/server";
import {
  MEADOWLAY_TENANT_ID,
  darajaAccessToken,
  darajaBaseUrl,
  darajaPassword,
  darajaTimestamp,
  missingDarajaEnv,
  sandboxOnly,
} from "@/lib/mpesa";

const accepted = () => NextResponse.json({ ResultCode: 0, ResultDesc: "Accepted" });

interface CallbackMetadataItem {
  Name: string;
  Value?: string | number;
}

interface StkCallbackBody {
  Body?: {
    stkCallback?: {
      CheckoutRequestID?: string;
      ResultCode?: number;
      ResultDesc?: string;
      CallbackMetadata?: { Item?: CallbackMetadataItem[] };
    };
  };
}

async function queryStk(checkoutRequestId: string): Promise<{ resultCode: string | null; resultDesc: string | null }> {
  const token = await darajaAccessToken();
  if (!token) return { resultCode: null, resultDesc: "query_auth_failed" };
  const timestamp = darajaTimestamp();
  const res = await fetch(`${darajaBaseUrl()}/mpesa/stkpushquery/v1/query`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      BusinessShortCode: process.env.DARAJA_SHORTCODE,
      Password: darajaPassword(timestamp),
      Timestamp: timestamp,
      CheckoutRequestID: checkoutRequestId,
    }),
    cache: "no-store",
  });
  const json = (await res.json().catch(() => ({}))) as {
    ResultCode?: string | number;
    ResultDesc?: string;
  };
  if (!res.ok || json.ResultCode == null) return { resultCode: null, resultDesc: "query_failed" };
  return { resultCode: String(json.ResultCode), resultDesc: json.ResultDesc ?? null };
}

export async function POST(req: Request) {
  const url = new URL(req.url);
  const expected = process.env.MPESA_CALLBACK_TOKEN;
  if (expected && url.searchParams.get("token") !== expected) {
    return NextResponse.json({ ResultCode: 1, ResultDesc: "Rejected" }, { status: 401 });
  }

  if (!sandboxOnly() || missingDarajaEnv().length > 0) {
    return accepted();
  }

  let payload: StkCallbackBody;
  try {
    payload = (await req.json()) as StkCallbackBody;
  } catch {
    return accepted();
  }

  const cb = payload?.Body?.stkCallback;
  if (!cb?.CheckoutRequestID) return accepted();

  const service = createServiceSupabaseClient();
  if (!service) return accepted();

  let order: {
    id: string;
    tenant_id: string;
    total_kes: number;
    payment_status: string;
    mpesa_receipt_number: string | null;
  } | null = null;

  const current = await service
    .from("tenant_orders")
    .select("id, tenant_id, total_kes, payment_status, mpesa_receipt_number")
    .eq("tenant_id", MEADOWLAY_TENANT_ID)
    .eq("checkout_request_id", cb.CheckoutRequestID)
    .maybeSingle();
  order = current.data;

  if (!order) {
    const initiated = await service
      .from("payment_events")
      .select("order_id")
      .eq("tenant_id", MEADOWLAY_TENANT_ID)
      .eq("checkout_request_id", cb.CheckoutRequestID)
      .eq("event_type", "stk_initiated")
      .maybeSingle();
    if (initiated.data?.order_id) {
      const prior = await service
        .from("tenant_orders")
        .select("id, tenant_id, total_kes, payment_status, mpesa_receipt_number")
        .eq("tenant_id", MEADOWLAY_TENANT_ID)
        .eq("id", initiated.data.order_id)
        .maybeSingle();
      order = prior.data;
    }
  }

  if (!order) return accepted();

  const items = cb.CallbackMetadata?.Item ?? [];
  const meta = (name: string) => items.find((i) => i.Name === name)?.Value;
  const receipt = meta("MpesaReceiptNumber") ? String(meta("MpesaReceiptNumber")) : null;
  const amount = meta("Amount") != null ? Math.round(Number(meta("Amount"))) : null;
  const payerPhone = meta("PhoneNumber") ? String(meta("PhoneNumber")) : null;

  let query: { resultCode: string | null; resultDesc: string | null };
  try {
    query = await queryStk(cb.CheckoutRequestID);
  } catch {
    query = { resultCode: null, resultDesc: "query_error" };
  }

  const callbackSuccess = Number(cb.ResultCode) === 0;
  const callbackDefinitiveFailure =
    !callbackSuccess && cb.ResultCode != null && Number(cb.ResultCode) !== 4999;
  const querySuccess = query.resultCode === "0";
  const amountMatches = amount != null && amount === Math.round(Number(order.total_kes));
  const verifiedPaid = callbackSuccess && querySuccess && amountMatches && !!receipt;
  // 4999 means Safaricom query still reports processing. On sandbox, Safaricom
  // frequently returns 4999 on stkpushquery even after delivering a non-zero
  // failure callback (e.g. 1032 cancelled, 1 insufficient funds, 1037 timeout).
  const queryDefinitiveFailure =
    query.resultCode != null && query.resultCode !== "0" && query.resultCode !== "4999";
  const confirmedFailure =
    !verifiedPaid &&
    (queryDefinitiveFailure || (callbackDefinitiveFailure && !querySuccess));

  // Paid status still requires BOTH callback=0 and query=0 + exact amount + receipt.
  const eventType = verifiedPaid
    ? "stk_callback_success"
    : confirmedFailure
      ? "stk_callback_failed"
      : "stk_callback_unverified";

  const recordedCode = verifiedPaid
    ? "0"
    : confirmedFailure
      ? (queryDefinitiveFailure ? query.resultCode! : String(cb.ResultCode))
      : (query.resultCode ?? String(cb.ResultCode ?? ""));

  const recordedDesc = verifiedPaid
    ? "Sandbox payment verified with Safaricom"
    : confirmedFailure
      ? (cb.ResultDesc || query.resultDesc || "Sandbox payment failed")
      : "Not marked paid. callback=" + String(cb.ResultCode) + "; query=" + String(query.resultCode ?? "unavailable") + "; amount_match=" + String(amountMatches);

  const { error: eventError } = await service.from("payment_events").insert({
    tenant_id: order.tenant_id,
    order_id: order.id,
    provider: "mpesa_daraja_sandbox",
    event_type: eventType,
    mpesa_receipt_number: receipt,
    checkout_request_id: cb.CheckoutRequestID,
    amount_kes: amount,
    payer_phone: payerPhone,
    shortcode: process.env.DARAJA_SHORTCODE ?? null,
    result_code: recordedCode,
    result_desc: recordedDesc,
    raw_payload: { sandbox: true, callback: payload, query },
  });

  if (eventError && eventError.code === "23505") {
    return accepted();
  }

  if (verifiedPaid && receipt) {
    const { data: receiptOwner } = await service
      .from("tenant_orders")
      .select("id")
      .eq("mpesa_receipt_number", receipt)
      .maybeSingle();
    if (receiptOwner && receiptOwner.id !== order.id) {
      return accepted();
    }

    await service
      .from("tenant_orders")
      .update({
        payment_status: "paid_verified",
        payment_verified_by: "daraja_callback",
        mpesa_receipt_number: receipt,
        payment_environment: "sandbox",
      })
      .eq("id", order.id)
      .neq("payment_status", "paid_verified");
  } else if (confirmedFailure && order.payment_status !== "paid_verified") {
    await service
      .from("tenant_orders")
      .update({ payment_status: "failed" })
      .eq("id", order.id)
      .neq("payment_status", "paid_verified");
  }

  return accepted();
}
