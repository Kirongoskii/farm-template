import { NextResponse } from "next/server";
import { createServiceSupabaseClient } from "@/lib/supabase/server";
import {
  darajaAccessToken,
  darajaBaseUrl,
  darajaPassword,
  darajaTimestamp,
  loadMeadowlayOrder,
  missingDarajaEnv,
  normalizeKenyaPhone,
  phonesMatch,
  sandboxOnly,
} from "@/lib/mpesa";

const PROMPT_WINDOW_MS = 10 * 60 * 1000;
const PROMPT_LIMIT = 3;
const PROMPT_COOLDOWN_MS = 45 * 1000;

export async function POST(req: Request) {
  if (!sandboxOnly()) {
    return NextResponse.json(
      { error: "Only sandbox test payments are enabled for this shop." },
      { status: 503 }
    );
  }

  const missing = missingDarajaEnv();
  if (missing.length > 0) {
    return NextResponse.json(
      {
        error: "Sandbox M-Pesa test payments are not switched on yet.",
        missing_env_vars: missing,
      },
      { status: 503 }
    );
  }

  let body: { order_code?: string; phone?: string; amount_kes?: number };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const orderCode = typeof body.order_code === "string" ? body.order_code.trim() : "";
  const phoneProof = typeof body.phone === "string" ? body.phone : "";
  if (!orderCode || !phoneProof) {
    return NextResponse.json({ error: "Enter the order ID and the phone number used on the order." }, { status: 400 });
  }

  const service = createServiceSupabaseClient();
  if (!service) {
    return NextResponse.json({ error: "Payment records are not available yet." }, { status: 503 });
  }

  const order = await loadMeadowlayOrder(orderCode);
  if (!order || !phonesMatch(order.customer_phone, phoneProof)) {
    return NextResponse.json({ error: "We could not match that order." }, { status: 404 });
  }
  if (order.order_status === "cancelled") {
    return NextResponse.json({ error: "This order was cancelled." }, { status: 409 });
  }
  if (order.payment_status === "paid_verified") {
    return NextResponse.json({ error: "This order is already paid.", payment_state: "successful" }, { status: 409 });
  }

  const payPhone = normalizeKenyaPhone(
    process.env.DARAJA_SANDBOX_PHONE?.trim() || order.customer_phone
  );
  if (!payPhone) {
    return NextResponse.json({ error: "The phone number on this order cannot receive an M-Pesa prompt." }, { status: 422 });
  }

  const amount = Math.round(Number(order.total_kes));
  if (!Number.isFinite(amount) || amount < 1) {
    return NextResponse.json({ error: "This order does not have a payable total." }, { status: 422 });
  }

  const since = new Date(Date.now() - PROMPT_WINDOW_MS).toISOString();
  const { data: recent } = await service
    .from("payment_events")
    .select("created_at")
    .eq("order_id", order.id)
    .eq("event_type", "stk_initiated")
    .gte("created_at", since)
    .order("created_at", { ascending: false });

  const prompts = recent ?? [];
  if (prompts.length >= PROMPT_LIMIT) {
    return NextResponse.json({ error: "Too many payment prompts for this order. Please wait a few minutes." }, { status: 429 });
  }
  if (prompts[0] && Date.now() - new Date(prompts[0].created_at).getTime() < PROMPT_COOLDOWN_MS) {
    return NextResponse.json({ error: "A payment prompt was just sent. Please wait a moment before requesting another." }, { status: 429 });
  }

  const shortcode = process.env.DARAJA_SHORTCODE!;
  const transactionType =
    process.env.DARAJA_SHORTCODE_TYPE === "till" ? "CustomerBuyGoodsOnline" : "CustomerPayBillOnline";

  try {
    const accessToken = await darajaAccessToken();
    if (!accessToken) {
      return NextResponse.json({ error: "Unable to start the sandbox M-Pesa test." }, { status: 502 });
    }
    const timestamp = darajaTimestamp();
    const callback = new URL(process.env.DARAJA_CALLBACK_URL!);
    if (process.env.MPESA_CALLBACK_TOKEN) {
      callback.searchParams.set("token", process.env.MPESA_CALLBACK_TOKEN);
    }

    const stkRes = await fetch(`${darajaBaseUrl()}/mpesa/stkpush/v1/processrequest`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        BusinessShortCode: shortcode,
        Password: darajaPassword(timestamp),
        Timestamp: timestamp,
        TransactionType: transactionType,
        Amount: amount,
        PartyA: payPhone,
        PartyB: shortcode,
        PhoneNumber: payPhone,
        CallBackURL: callback.toString(),
        AccountReference: order.order_code.slice(0, 12),
        TransactionDesc: "Sandbox test",
      }),
    });

    const stkJson = (await stkRes.json()) as {
      CheckoutRequestID?: string;
      ResponseCode?: string;
      ResponseDescription?: string;
      CustomerMessage?: string;
      errorMessage?: string;
    };

    if (!stkRes.ok || stkJson.ResponseCode !== "0" || !stkJson.CheckoutRequestID) {
      return NextResponse.json(
        { error: "The sandbox M-Pesa prompt could not be sent." },
        { status: 502 }
      );
    }

    await service.from("payment_events").insert({
      tenant_id: order.tenant_id,
      order_id: order.id,
      provider: "mpesa_daraja_sandbox",
      event_type: "stk_initiated",
      checkout_request_id: stkJson.CheckoutRequestID,
      amount_kes: amount,
      payer_phone: payPhone,
      shortcode,
      result_code: stkJson.ResponseCode,
      result_desc: stkJson.ResponseDescription ?? null,
      raw_payload: { sandbox: true, checkout_request_id: stkJson.CheckoutRequestID },
    });

    await service
      .from("tenant_orders")
      .update({
        payment_status: "stk_sent",
        checkout_request_id: stkJson.CheckoutRequestID,
        payment_environment: "sandbox",
      })
      .eq("id", order.id)
      .neq("payment_status", "paid_verified");

    return NextResponse.json({
      ok: true,
      sandbox: true,
      payment_state: "pending",
      order_code: order.order_code,
      amount_kes: amount,
      message: "Sandbox test prompt sent. Approve it on the test phone.",
    });
  } catch {
    return NextResponse.json({ error: "Could not reach the sandbox M-Pesa service." }, { status: 502 });
  }
}
