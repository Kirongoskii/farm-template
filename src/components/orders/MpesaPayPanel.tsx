"use client";

import { useEffect, useState } from "react";

type PaymentState = "unpaid" | "pending" | "successful" | "failed";

const LABEL: Record<PaymentState, string> = {
  unpaid: "Not paid yet",
  pending: "Waiting for M-Pesa confirmation",
  successful: "Sandbox test payment received",
  failed: "Payment was not completed",
};

export default function MpesaPayPanel({
  orderCode,
  phone,
  water = false,
}: {
  orderCode: string;
  phone: string;
  water?: boolean;
}) {
  const [state, setState] = useState<PaymentState>("unpaid");
  const [message, setMessage] = useState("This is a sandbox test. No real money is collected until live payments are switched on.");
  const [busy, setBusy] = useState(false);

  async function refresh() {
    const r = await fetch("/api/mpesa/status", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ order_code: orderCode, phone }),
    });
    const j = (await r.json().catch(() => ({}))) as { payment_state?: PaymentState };
    if (r.ok && j.payment_state) setState(j.payment_state);
  }

  useEffect(() => {
    const timer = window.setInterval(() => {
      void refresh();
    }, 4000);
    const first = window.setTimeout(() => {
      void refresh();
    }, 0);
    return () => {
      window.clearInterval(timer);
      window.clearTimeout(first);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orderCode, phone]);

  async function pay() {
    setBusy(true);
    try {
      const r = await fetch("/api/mpesa/stk-push", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ order_code: orderCode, phone }),
      });
      const j = (await r.json().catch(() => ({}))) as { error?: string; message?: string; payment_state?: PaymentState };
      if (!r.ok) {
        setMessage(j.error || "The sandbox payment prompt is not available yet.");
        if (j.payment_state) setState(j.payment_state);
      } else {
        setState(j.payment_state ?? "pending");
        setMessage(j.message || "Sandbox test prompt sent.");
      }
    } catch {
      setMessage("Could not request the payment prompt. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      className={
        "mt-5 rounded-xl border px-4 py-4 " +
        (water ? "border-[#DCE6F0] bg-[#F4F8FC]" : "border-brown/15 bg-white/70")
      }
      data-mpesa-panel
    >
      <p className="label text-brown-soft">Sandbox M-Pesa test</p>
      <p className="mt-1 font-display text-xl" data-payment-state>{LABEL[state]}</p>
      <p className="mt-1 text-[13.5px] text-brown-soft">{message}</p>
      {state !== "successful" && (
        <button
          type="button"
          onClick={() => void pay()}
          disabled={busy || state === "pending"}
          className="mt-3 inline-flex min-h-[44px] items-center rounded-full bg-brown px-5 text-sm font-medium text-cream disabled:opacity-60"
          data-mpesa-pay
        >
          {busy ? "Sending prompt…" : state === "failed" ? "Try sandbox payment again" : "Send sandbox M-Pesa prompt"}
        </button>
      )}
    </div>
  );
}
