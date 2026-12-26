import { NextResponse } from "next/server";
import { createServiceSupabaseClient } from "@/lib/supabase/server";

function normalizeKenyaPhone(input: string): string | null {
  const digits = input.replace(/\D/g, "");
  if (digits.startsWith("254") && digits.length === 12) return digits;
  if (digits.startsWith("0") && digits.length === 10) return "254" + digits.slice(1);
  if ((digits.startsWith("7") || digits.startsWith("1")) && digits.length === 9) return "254" + digits;
  return null;
}

function darajaTimestamp(): string {
  const d = new Date();
  const eat = new Date(d.getTime() + 3 * 60 * 60 * 1000);
  const pad = (n: number) => String(n).padStart(2, "0");
  return (
    eat.getUTCFullYear() +
    pad(eat.getUTCMonth() + 1) +
    pad(eat.getUTCDate()) +
    pad(eat.getUTCHours()) +
    pad(eat.getUTCMinutes()) +
    pad(eat.getUTCSeconds())
  );
}

export async function POST(req: Request) {
  const requiredEnv = [
    "DARAJA_CONSUMER_KEY",
    "DARAJA_CONSUMER_SECRET",
    "DARAJA_SHORTCODE",
    "DARAJA_PASSKEY",
    "DARAJA_CALLBACK_URL",
  ] as const;

  const missingEnv = requiredEnv.filter((key) => !process.env[key]);
  if (missingEnv.length > 0) {
    return NextResponse.json(
      {
        error: "Direct M-Pesa Confirmation is not configured yet.",
        missing_env_vars: missingEnv,
      },
      { status: 503 }
    );
  }

  let body: {
    tenant_id?: string;
    tenant_slug?: string;
    order_id?: string;
    order_code?: string;
    phone?: string;
    amount_kes?: number;
  };

  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
  }

  const phone = body.phone ? normalizeKenyaPhone(body.phone) : null;
  const amount = Math.round(Number(body.amount_kes ?? 0));

  if (!phone) {
    return NextResponse.json({ error: "Enter a valid Kenyan phone number (07XX or 01XX)." }, { status: 400 });
  }
  if (!Number.isFinite(amount) || amount < 1) {
    return NextResponse.json({ error: "Amount must be at least KSh 1." }, { status: 400 });
  }

  const service = createServiceSupabaseClient();
  let tenantId = body.tenant_id ?? null;
  let orderId = body.order_id ?? null;
  let accountRef = body.order_code ?? "ORIGIN-ORDER";
  let shortcode = process.env.DARAJA_SHORTCODE!;
  let transactionType =
    process.env.DARAJA_SHORTCODE_TYPE === "till"
      ? "CustomerBuyGoodsOnline"
      : "CustomerPayBillOnline";

  if (service) {
    if (!tenantId && body.tenant_slug) {
      const { data: t } = await service
        .from("tenants")
        .select("id, mpesa_shortcode, mpesa_shortcode_type")
        .eq("slug", body.tenant_slug)
        .maybeSingle();
      if (t) {
        tenantId = t.id;
        if (t.mpesa_shortcode) shortcode = t.mpesa_shortcode;
        if (t.mpesa_shortcode_type === "till") transactionType = "CustomerBuyGoodsOnline";
      }
    }
    if (orderId) {
      const { data: ord } = await service
        .from("tenant_orders")
        .select("id, tenant_id, order_code")
        .eq("id", orderId)
        .maybeSingle();
      if (ord) {
        tenantId = tenantId ?? ord.tenant_id;
        accountRef = ord.order_code;
      }
    } else if (tenantId && body.order_code) {
      const { data: ord } = await service
        .from("tenant_orders")
        .select("id, order_code")
        .eq("tenant_id", tenantId)
        .eq("order_code", body.order_code)
        .maybeSingle();
      if (ord) {
        orderId = ord.id;
        accountRef = ord.order_code;
      }
    }
  }

  const baseUrl =
    process.env.DARAJA_ENV === "production"
      ? "https://api.safaricom.co.ke"
      : "https://sandbox.safaricom.co.ke";

  try {
    const authHeader = Buffer.from(
      `${process.env.DARAJA_CONSUMER_KEY}:${process.env.DARAJA_CONSUMER_SECRET}`
    ).toString("base64");

    const tokenRes = await fetch(
      `${baseUrl}/oauth/v1/generate?grant_type=client_credentials`,
      { headers: { Authorization: `Basic ${authHeader}` }, cache: "no-store" }
    );
    if (!tokenRes.ok) {
      return NextResponse.json({ error: "Unable to authenticate with Safaricom M-Pesa." }, { status: 502 });
    }
    const tokenJson = (await tokenRes.json()) as { access_token?: string };
    const accessToken = tokenJson.access_token;
    if (!accessToken) {
      return NextResponse.json({ error: "Missing Safaricom access token." }, { status: 502 });
    }

    const timestamp = darajaTimestamp();
    const password = Buffer.from(`${shortcode}${process.env.DARAJA_PASSKEY}${timestamp}`).toString("base64");

    const stkPayload = {
      BusinessShortCode: shortcode,
      Password: password,
      Timestamp: timestamp,
      TransactionType: transactionType,
      Amount: amount,
      PartyA: phone,
      PartyB: shortcode,
      PhoneNumber: phone,
      CallBackURL: process.env.DARAJA_CALLBACK_URL,
      AccountReference: accountRef.slice(0, 12),
      TransactionDesc: `Order ${accountRef}`.slice(0, 13),
    };

    const stkRes = await fetch(`${baseUrl}/mpesa/stkpush/v1/processrequest`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(stkPayload),
    });

    const stkJson = (await stkRes.json()) as {
      MerchantRequestID?: string;
      CheckoutRequestID?: string;
      ResponseCode?: string;
      ResponseDescription?: string;
      CustomerMessage?: string;
      errorMessage?: string;
    };

    if (!stkRes.ok || stkJson.ResponseCode !== "0") {
      return NextResponse.json(
        {
          error: stkJson.errorMessage ?? stkJson.ResponseDescription ?? "M-Pesa prompt failed.",
          details: stkJson,
        },
        { status: 502 }
      );
    }

    if (service && tenantId) {
      await service.from("payment_events").insert({
        tenant_id: tenantId,
        order_id: orderId,
        provider: "mpesa_daraja",
        event_type: "stk_initiated",
        checkout_request_id: stkJson.CheckoutRequestID ?? null,
        amount_kes: amount,
        payer_phone: phone,
        shortcode,
        result_code: stkJson.ResponseCode ?? null,
        result_desc: stkJson.ResponseDescription ?? null,
        raw_payload: stkJson,
      });

      if (orderId && stkJson.CheckoutRequestID) {
        await service
          .from("tenant_orders")
          .update({
            payment_status: "stk_sent",
            checkout_request_id: stkJson.CheckoutRequestID,
          })
          .eq("id", orderId);
      }
    }

    return NextResponse.json({
      ok: true,
      checkout_request_id: stkJson.CheckoutRequestID,
      merchant_request_id: stkJson.MerchantRequestID,
      customer_message: stkJson.CustomerMessage ?? "M-Pesa prompt sent to customer phone.",
    });
  } catch {
    return NextResponse.json({ error: "Network error reaching Safaricom M-Pesa." }, { status: 502 });
  }
}
