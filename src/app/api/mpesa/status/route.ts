import { NextResponse } from "next/server";
import { loadMeadowlayOrder, phonesMatch, publicPaymentState } from "@/lib/mpesa";
import { reconcileMeadowlayPayment } from "@/lib/mpesa-reconcile";
import { createServiceSupabaseClient } from "@/lib/supabase/server";

export async function POST(req: Request) {
  let body: { order_code?: string; phone?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  const orderCode = typeof body.order_code === "string" ? body.order_code.trim() : "";
  const phone = typeof body.phone === "string" ? body.phone : "";
  if (!orderCode || !phone) {
    return NextResponse.json({ error: "Enter the order ID and phone number." }, { status: 400 });
  }
  if (!createServiceSupabaseClient()) {
    return NextResponse.json({ error: "Payment status is not available yet." }, { status: 503 });
  }
  const order = await loadMeadowlayOrder(orderCode);
  if (!order || !phonesMatch(order.customer_phone, phone)) {
    return NextResponse.json({ error: "We could not match that order." }, { status: 404 });
  }
  const current = await reconcileMeadowlayPayment(order);
  return NextResponse.json({
    ok: true,
    order_code: current.order_code,
    payment_state: publicPaymentState(current.payment_status),
    sandbox: current.payment_environment !== "production",
    amount_kes: current.total_kes,
  });
}
