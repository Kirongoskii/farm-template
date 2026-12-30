import { createServiceSupabaseClient } from "@/lib/supabase/server";
import {
  MEADOWLAY_TENANT_ID,
  darajaAccessToken,
  darajaBaseUrl,
  darajaPassword,
  darajaTimestamp,
  missingDarajaEnv,
  sandboxOnly,
  type StoredOrder,
} from "@/lib/mpesa";

const QUERY_GAP_MS = 15_000;

export type QueryResult = { resultCode: string | null; resultDesc: string | null };

export type StoredCallback = {
  resultCode: number | null;
  amount: number | null;
  receipt: string | null;
};

export type CheckoutAttempt = {
  checkoutId: string;
  initiatedAt: string;
  queryCode: string | null;
  callbacks: StoredCallback[];
};

export type ReconcileDecision =
  | { action: "paid"; receipt: string }
  | { action: "failed" }
  | { action: "pending" }
  | { action: "unchanged" };

export function isStillProcessing(code: string | null): boolean {
  return code == null || code === "4999";
}

export function isFinalFailure(code: string | null): boolean {
  return code != null && code !== "0" && code !== "4999";
}

function callbackQualifies(callback: StoredCallback, totalKes: number): boolean {
  return (
    callback.resultCode === 0 &&
    !!callback.receipt &&
    callback.amount != null &&
    callback.amount === Math.round(Number(totalKes))
  );
}

/** Decide the order result from every checkout attempt, newest first. */
export function decideReconciliation(
  attempts: CheckoutAttempt[],
  totalKes: number,
  currentStatus: string
): ReconcileDecision {
  if (currentStatus === "paid_verified") return { action: "unchanged" };
  if (attempts.length === 0) return { action: "unchanged" };

  for (const attempt of attempts) {
    if (attempt.queryCode !== "0") continue;
    const match = attempt.callbacks.find((callback) => callbackQualifies(callback, totalKes));
    if (match?.receipt) return { action: "paid", receipt: match.receipt };
  }

  const newest = attempts[0];
  const hasDefinitiveCallbackFailure = newest.callbacks.some(
    (cb) => cb.resultCode != null && cb.resultCode !== 0 && cb.resultCode !== 4999
  );
  const hasSuccessCallback = newest.callbacks.some((cb) => cb.resultCode === 0);
  if (
    isFinalFailure(newest.queryCode) ||
    (isStillProcessing(newest.queryCode) && hasDefinitiveCallbackFailure && !hasSuccessCallback)
  ) {
    return { action: "failed" };
  }
  if (currentStatus === "failed" && isStillProcessing(newest.queryCode)) return { action: "unchanged" };
  return { action: "pending" };
}

export async function queryStk(checkoutRequestId: string): Promise<QueryResult> {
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

type EventRow = {
  event_type: string;
  checkout_request_id: string | null;
  created_at: string;
  raw_payload: unknown;
};

function readStoredCallback(raw: unknown): StoredCallback | null {
  if (!raw || typeof raw !== "object") return null;
  const payload = raw as {
    callback?: {
      Body?: {
        stkCallback?: {
          ResultCode?: number;
          CallbackMetadata?: { Item?: Array<{ Name?: string; Value?: string | number }> };
        };
      };
    };
  };
  const cb = payload.callback?.Body?.stkCallback;
  if (!cb) return null;
  const items = cb.CallbackMetadata?.Item ?? [];
  const meta = (name: string) => items.find((item) => item.Name === name)?.Value;
  const receipt = meta("MpesaReceiptNumber") ? String(meta("MpesaReceiptNumber")) : null;
  const amount = meta("Amount") != null ? Math.round(Number(meta("Amount"))) : null;
  return {
    resultCode: cb.ResultCode == null ? null : Number(cb.ResultCode),
    amount: amount != null && Number.isFinite(amount) ? amount : null,
    receipt,
  };
}

export async function reconcileMeadowlayPayment(order: StoredOrder): Promise<StoredOrder> {
  if (order.payment_status === "paid_verified") return order;
  if (!sandboxOnly() || missingDarajaEnv().length > 0) return order;

  const service = createServiceSupabaseClient();
  if (!service) return order;

  const { data } = await service
    .from("payment_events")
    .select("event_type, checkout_request_id, created_at, raw_payload")
    .eq("tenant_id", MEADOWLAY_TENANT_ID)
    .eq("order_id", order.id)
    .in("event_type", [
      "stk_initiated",
      "stk_callback_success",
      "stk_callback_failed",
      "stk_callback_unverified",
      "stk_query_poll",
    ])
    .order("created_at", { ascending: false });

  const events = (data ?? []) as EventRow[];
  const initiated = events.filter((event) => event.event_type === "stk_initiated" && event.checkout_request_id);
  if (initiated.length === 0) return order;

  const lastPoll = events.find((event) => event.event_type === "stk_query_poll");
  if (lastPoll && Date.now() - new Date(lastPoll.created_at).getTime() < QUERY_GAP_MS) return order;

  const attempts: CheckoutAttempt[] = [];
  const seen = new Set<string>();
  for (const event of initiated) {
    const checkoutId = event.checkout_request_id!;
    if (seen.has(checkoutId)) continue;
    seen.add(checkoutId);
    const callbacks = events
      .filter(
        (row) =>
          row.checkout_request_id === checkoutId &&
          (row.event_type === "stk_callback_success" ||
            row.event_type === "stk_callback_failed" ||
            row.event_type === "stk_callback_unverified")
      )
      .map((row) => readStoredCallback(row.raw_payload))
      .filter((row): row is StoredCallback => row != null);

    let query: QueryResult;
    try {
      query = await queryStk(checkoutId);
    } catch {
      query = { resultCode: null, resultDesc: "query_error" };
    }

    await service.from("payment_events").insert({
      tenant_id: MEADOWLAY_TENANT_ID,
      order_id: order.id,
      provider: "mpesa_daraja_sandbox",
      event_type: "stk_query_poll",
      checkout_request_id: checkoutId,
      result_code: query.resultCode,
      result_desc: query.resultDesc,
      raw_payload: { sandbox: true, query },
    });

    attempts.push({
      checkoutId,
      initiatedAt: event.created_at,
      queryCode: query.resultCode,
      callbacks,
    });
  }

  const decision = decideReconciliation(attempts, Number(order.total_kes), order.payment_status);

  if (decision.action === "paid") {
    const { data: receiptOwner } = await service
      .from("tenant_orders")
      .select("id")
      .eq("mpesa_receipt_number", decision.receipt)
      .maybeSingle();
    if (receiptOwner && receiptOwner.id !== order.id) return order;

    const { error } = await service
      .from("tenant_orders")
      .update({
        payment_status: "paid_verified",
        payment_verified_by: "daraja_query",
        mpesa_receipt_number: decision.receipt,
        payment_environment: "sandbox",
      })
      .eq("id", order.id)
      .eq("tenant_id", MEADOWLAY_TENANT_ID)
      .neq("payment_status", "paid_verified");
    if (error) return order;
    return { ...order, payment_status: "paid_verified", mpesa_receipt_number: decision.receipt, payment_environment: "sandbox" };
  }

  if (decision.action === "failed" && order.payment_status !== "paid_verified") {
    await service
      .from("tenant_orders")
      .update({ payment_status: "failed" })
      .eq("id", order.id)
      .eq("tenant_id", MEADOWLAY_TENANT_ID)
      .neq("payment_status", "paid_verified");
    return { ...order, payment_status: "failed" };
  }

  return order;
}
