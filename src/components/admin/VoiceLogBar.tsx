"use client";

import { useMemo, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import {
  formatKes,
  getEatDateString,
  type CatalogItem,
  type DeliveryZone,
  type TenantOrder,
} from "@/lib/tenant-types";
import {
  EXPENSE_CATEGORIES,
  parseVoiceCommand,
  type VoiceAction,
} from "@/lib/voice-parser";

interface SpeechRecLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: { results: ArrayLike<{ 0: { transcript: string } }> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export default function VoiceLogBar({
  tenantId,
  userId,
  isOwner,
  catalog,
  zones,
  onCatalogUpdated,
  onOrderCreated,
  onNotify,
}: {
  tenantId: string;
  userId: string;
  isOwner: boolean;
  catalog: CatalogItem[];
  zones: DeliveryZone[];
  onCatalogUpdated: (updated: CatalogItem[]) => void;
  onOrderCreated: (order: TenantOrder) => void;
  onNotify: (msg: string) => void;
}) {
  const [transcript, setTranscript] = useState("");
  const [listening, setListening] = useState(false);
  const [actions, setActions] = useState<VoiceAction[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const recRef = useRef<SpeechRecLike | null>(null);

  const speechSupported = useMemo(() => {
    if (typeof window === "undefined") return false;
    const w = window as unknown as Record<string, unknown>;
    return Boolean(w.SpeechRecognition || w.webkitSpeechRecognition);
  }, []);

  function runParse(text: string) {
    setError("");
    const parsed = parseVoiceCommand(text, catalog, zones);
    setActions(parsed);
    if (text.trim() && parsed.length === 0) {
      setError(
        "Couldn't spot a stock count, expense, or sale yet. Try phrasing like: \"68 full trays left, spent 4,500 on layers mash, sold 4 half trays to Grace in Karen.\""
      );
    }
  }

  function toggleListening() {
    setError("");
    if (listening && recRef.current) {
      recRef.current.stop();
      setListening(false);
      return;
    }

    const w = window as unknown as {
      SpeechRecognition?: new () => SpeechRecLike;
      webkitSpeechRecognition?: new () => SpeechRecLike;
    };
    const Ctor = w.SpeechRecognition ?? w.webkitSpeechRecognition;
    if (!Ctor) {
      setError("Voice recording isn't supported in this browser — type your update in the box instead.");
      return;
    }

    try {
      const rec = new Ctor();
      rec.lang = "en-KE";
      rec.continuous = false;
      rec.interimResults = true;
      let latest = "";
      rec.onresult = (ev) => {
        const parts: string[] = [];
        for (let i = 0; i < ev.results.length; i++) {
          parts.push(ev.results[i][0].transcript);
        }
        latest = parts.join(" ").trim();
        setTranscript(latest);
      };
      rec.onerror = (ev) => {
        setListening(false);
        if (ev.error !== "no-speech" && ev.error !== "aborted") {
          setError("Could not capture microphone audio. Check mic permission or type your update below.");
        }
      };
      rec.onend = () => {
        setListening(false);
        if (latest) runParse(latest);
      };
      recRef.current = rec;
      setListening(true);
      rec.start();
    } catch {
      setListening(false);
      setError("Could not start microphone. Type your update in the box instead.");
    }
  }

  function updateAction(id: string, patch: Partial<VoiceAction>) {
    setActions((prev) =>
      prev.map((a) => (a.id === id ? ({ ...a, ...patch } as VoiceAction) : a))
    );
  }

  function removeAction(id: string) {
    setActions((prev) => prev.filter((a) => a.id !== id));
  }

  async function saveAll() {
    if (actions.length === 0 || saving) return;
    setSaving(true);
    setError("");
    const supabase = createClient();
    const updatedCatalog = [...catalog];
    let savedCount = 0;

    try {
      for (const act of actions) {
        if (act.kind === "stock") {
          const idx = updatedCatalog.findIndex((c) => c.id === act.catalogItemId);
          if (idx === -1) continue;
          const prevQty = updatedCatalog[idx].stock_qty ?? 0;
          const nextQty = act.mode === "add" ? prevQty + act.qty : act.qty;
          const { data, error: stockErr } = await supabase
            .from("catalog_items")
            .update({
              stock_qty: nextQty,
              is_available: nextQty > 0,
              updated_by: userId,
              updated_at: new Date().toISOString(),
            })
            .eq("id", act.catalogItemId)
            .eq("tenant_id", tenantId)
            .select("*")
            .single();
          if (stockErr) throw new Error(stockErr.message);
          if (data) updatedCatalog[idx] = data as CatalogItem;

          // Best-effort log
          await supabase.from("stock_change_log").insert({
            tenant_id: tenantId,
            catalog_item_id: act.catalogItemId,
            item_name: act.itemName,
            previous_qty: prevQty,
            new_qty: nextQty,
            change_amount: nextQty - prevQty,
            source: "voice_log",
            note: act.rawClause,
            created_by: userId,
          });
          savedCount++;
        } else if (act.kind === "expense") {
          if (!isOwner) continue;
          const { error: expErr } = await supabase.from("farm_expenses").insert({
            tenant_id: tenantId,
            spent_on: getEatDateString(),
            category: act.category,
            description: act.description,
            amount_kes: act.amountKes,
            created_by: userId,
          });
          if (expErr) throw new Error(expErr.message);
          savedCount++;
        } else if (act.kind === "sale") {
          const zone = zones.find((z) => z.id === act.zoneId);
          const subtotal = act.qty * act.unitPriceKes;
          const deliveryFee = zone?.delivery_fee_kes ?? 0;
          const orderCode = `VCE-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
          const { data: ordData, error: ordErr } = await supabase
            .from("tenant_orders")
            .insert({
              tenant_id: tenantId,
              order_code: orderCode,
              channel: "phone",
              customer_name: act.customerName,
              customer_phone: act.customerPhone || "0700000000",
              delivery_zone_id: act.zoneId,
              delivery_address: act.zoneName,
              items: [
                {
                  sku: updatedCatalog.find((c) => c.id === act.catalogItemId)?.sku,
                  name: act.itemName,
                  qty: act.qty,
                  unit_price_kes: act.unitPriceKes,
                },
              ],
              subtotal_kes: subtotal,
              delivery_fee_kes: deliveryFee,
              total_kes: subtotal + deliveryFee,
              payment_status: "unpaid",
              order_status: "confirmed",
              notes: `Logged via voice: ${act.rawClause}`,
            })
            .select("*")
            .single();
          if (ordErr) throw new Error(ordErr.message);
          if (ordData) onOrderCreated(ordData as TenantOrder);
          savedCount++;
        }
      }

      onCatalogUpdated(updatedCatalog);
      setActions([]);
      setTranscript("");
      onNotify(`Saved ${savedCount} voice ${savedCount === 1 ? "update" : "updates"} to your farm records.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save voice updates.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="mb-6 rounded-3xl border border-brown/15 bg-white p-4 sm:p-5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-brown/55">
            Hands-Free Voice Log
          </p>
          <h2 className="font-display text-lg sm:text-xl text-brown">
            Talk to your farm — update stock, expenses, and sales in one sentence
          </h2>
        </div>

        <button
          type="button"
          onClick={toggleListening}
          className={
            "inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold transition-all cursor-pointer " +
            (listening
              ? "bg-red-600 text-white shadow-md animate-pulse"
              : "bg-brown text-cream hover:bg-brown/90")
          }
        >
          <span aria-hidden="true">{listening ? "●" : "🎙️"}</span>
          <span>{listening ? "Listening… Tap to stop" : speechSupported ? "Tap & Speak" : "Voice / Quick Log"}</span>
        </button>
      </div>

      <div className="mt-3 flex flex-col gap-2 sm:flex-row">
        <input
          type="text"
          value={transcript}
          onChange={(e) => setTranscript(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              runParse(transcript);
            }
          }}
          placeholder='Say or type: "Sold 12 full trays to Grace in Karen, spent 4,500 on layers mash, 68 full trays left"'
          className="flex-1 rounded-full border border-brown/20 bg-cream/60 px-4 py-2.5 text-sm text-brown outline-none focus:border-brown"
        />
        <button
          type="button"
          onClick={() => runParse(transcript)}
          disabled={!transcript.trim()}
          className="rounded-full bg-yolk px-5 py-2.5 text-sm font-semibold text-brown transition-all hover:brightness-95 cursor-pointer disabled:opacity-45"
        >
          Preview Updates
        </button>
      </div>

      {error && (
        <p className="mt-2.5 rounded-xl bg-amber-50 px-3.5 py-2 text-xs text-amber-950 border border-amber-300/60">
          {error}
        </p>
      )}

      {actions.length > 0 && (
        <div className="mt-4 space-y-2.5 border-t border-brown/10 pt-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-medium text-brown/75">
              Review {actions.length} detected {actions.length === 1 ? "update" : "updates"} before saving:
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setActions([])}
                className="rounded-full border border-brown/20 px-3 py-1.5 text-xs font-medium text-brown hover:bg-cream cursor-pointer"
              >
                Clear
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={saveAll}
                className="rounded-full bg-emerald-700 px-4 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800 cursor-pointer disabled:opacity-50"
              >
                {saving ? "Saving…" : `Save All (${actions.length})`}
              </button>
            </div>
          </div>

          <div className="grid gap-2.5 sm:grid-cols-2">
            {actions.map((act) => (
              <div
                key={act.id}
                className="rounded-2xl border border-brown/15 bg-cream/55 p-3 text-sm"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-full bg-brown/10 px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-brown">
                    {act.kind === "stock" ? "Stock Update" : act.kind === "expense" ? "Expense" : "Quick Sale"}
                  </span>
                  <button
                    type="button"
                    onClick={() => removeAction(act.id)}
                    className="text-xs text-brown/55 hover:text-red-700 cursor-pointer"
                  >
                    Remove
                  </button>
                </div>

                {act.kind === "stock" && (
                  <div className="mt-2 space-y-2">
                    <p className="font-medium text-brown">{act.itemName}</p>
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <select
                        value={act.mode}
                        onChange={(e) =>
                          updateAction(act.id, { mode: e.target.value as "set" | "add" })
                        }
                        className="rounded-lg border border-brown/20 bg-white px-2 py-1"
                      >
                        <option value="set">Set total to</option>
                        <option value="add">Add to current ({act.currentQty})</option>
                      </select>
                      <input
                        type="number"
                        min={0}
                        value={act.qty}
                        onChange={(e) =>
                          updateAction(act.id, { qty: Math.max(0, Number(e.target.value) || 0) })
                        }
                        className="w-20 rounded-lg border border-brown/20 bg-white px-2 py-1 font-medium"
                      />
                      <span className="text-brown/65">
                        → New stock: <strong>{act.mode === "add" ? act.currentQty + act.qty : act.qty}</strong>
                      </span>
                    </div>
                  </div>
                )}

                {act.kind === "expense" && (
                  <div className="mt-2 space-y-2">
                    {!isOwner ? (
                      <p className="text-xs text-amber-900">Only owners can log expenses.</p>
                    ) : (
                      <>
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <select
                            value={act.category}
                            onChange={(e) => updateAction(act.id, { category: e.target.value })}
                            className="rounded-lg border border-brown/20 bg-white px-2 py-1"
                          >
                            {EXPENSE_CATEGORIES.map((c) => (
                              <option key={c} value={c}>
                                {c}
                              </option>
                            ))}
                          </select>
                          <input
                            type="number"
                            min={1}
                            value={act.amountKes}
                            onChange={(e) =>
                              updateAction(act.id, { amountKes: Math.max(0, Number(e.target.value) || 0) })
                            }
                            className="w-24 rounded-lg border border-brown/20 bg-white px-2 py-1 font-medium"
                          />
                          <span className="text-brown/65">{formatKes(act.amountKes)}</span>
                        </div>
                        <input
                          type="text"
                          value={act.description}
                          onChange={(e) => updateAction(act.id, { description: e.target.value })}
                          className="w-full rounded-lg border border-brown/20 bg-white px-2.5 py-1 text-xs"
                        />
                      </>
                    )}
                  </div>
                )}

                {act.kind === "sale" && (
                  <div className="mt-2 space-y-1.5 text-xs">
                    <p className="font-medium text-brown">
                      {act.qty} × {act.itemName} · {formatKes(act.qty * act.unitPriceKes)}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <input
                        type="text"
                        value={act.customerName}
                        onChange={(e) => updateAction(act.id, { customerName: e.target.value })}
                        placeholder="Customer name"
                        className="flex-1 min-w-[110px] rounded-lg border border-brown/20 bg-white px-2 py-1"
                      />
                      <span className="rounded-lg bg-white px-2 py-1 text-brown/75 border border-brown/10">
                        {act.zoneName}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
