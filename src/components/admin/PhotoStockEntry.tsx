"use client";

import { useMemo, useRef, useState } from "react";

type CatalogOption = {
  id: string;
  name: string;
  unit: string | null;
  stock_qty: number | null;
};

type ReviewLine = {
  key: string;
  readAs: string;
  quantity: string;
  catalogItemId: string;
  uncertain: boolean;
  unmatched: boolean;
  note: string | null;
};

type ScanItem = {
  readAs: string;
  quantity: number | null;
  catalogItemId: string | null;
  uncertain: boolean;
  unmatched: boolean;
  note: string | null;
};

type ScanMode = "list" | "stock";

export default function PhotoStockEntry({
  tenantId,
  catalog,
  onSaved,
}: {
  tenantId: string;
  catalog: CatalogOption[];
  onSaved: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<ScanMode>("list");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lines, setLines] = useState<ReviewLine[] | null>(null);
  const [options, setOptions] = useState<CatalogOption[]>(catalog);
  const [applyMode, setApplyMode] = useState<"add" | "replace">("add");
  const [preview, setPreview] = useState<string | null>(null);
  const [savedBatch, setSavedBatch] = useState<string | null>(null);
  const [savedNote, setSavedNote] = useState<string | null>(null);
  const requestId = useRef<string>("");
  const cameraRef = useRef<HTMLInputElement>(null);
  const uploadRef = useRef<HTMLInputElement>(null);

  const flagged = useMemo(
    () => (lines ?? []).filter((line) => line.uncertain || line.unmatched || !line.catalogItemId).length,
    [lines]
  );

  function resetReview() {
    setLines(null);
    setSavedBatch(null);
    setSavedNote(null);
    setError(null);
    if (preview) URL.revokeObjectURL(preview);
    setPreview(null);
  }

  async function scan(file: File) {
    setBusy(true);
    setError(null);
    setSavedBatch(null);
    setSavedNote(null);
    if (preview) URL.revokeObjectURL(preview);
    setPreview(URL.createObjectURL(file));
    const form = new FormData();
    form.set("tenant_id", tenantId);
    form.set("mode", mode);
    form.set("photo", file);
    try {
      const response = await fetch("/api/admin/photo-stock/scan", { method: "POST", body: form });
      const body = (await response.json()) as {
        error?: string;
        items?: ScanItem[];
        catalog?: CatalogOption[];
      };
      if (!response.ok) {
        setLines(null);
        setError(body.error || "The photo could not be read.");
        return;
      }
      setOptions(body.catalog ?? catalog);
      const mapped = (body.items ?? []).map((item, index) => ({
        key: String(Date.now()) + "-" + index,
        readAs: item.readAs,
        quantity: item.quantity == null ? "" : String(item.quantity),
        catalogItemId: item.catalogItemId ?? "",
        uncertain: item.uncertain,
        unmatched: item.unmatched,
        note: item.note,
      }));
      setLines(mapped);
      requestId.current = crypto.randomUUID();
      if (mapped.length === 0) {
        setError("No products or quantities were found in that photo. Try a clearer photo, or enter the counts by hand.");
      }
    } catch {
      setError("The photo could not be read. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  function updateLine(key: string, patch: Partial<ReviewLine>) {
    setLines((current) => (current ?? []).map((line) => (line.key === key ? { ...line, ...patch } : line)));
  }

  async function save() {
    if (!lines) return;
    const chosen = lines.filter((line) => line.catalogItemId);
    if (chosen.length === 0) {
      setError("Match at least one product before saving.");
      return;
    }
    const items = [];
    for (const line of chosen) {
      const quantity = Number(line.quantity);
      if (line.quantity.trim() === "" || !Number.isInteger(quantity) || quantity < 0) {
        setError("Enter a whole number for every product you want to save, or remove that line.");
        return;
      }
      const product = options.find((item) => item.id === line.catalogItemId);
      items.push({
        id: line.catalogItemId,
        quantity,
        expected_stock: product?.stock_qty ?? null,
      });
    }
    setBusy(true);
    setError(null);
    try {
      const response = await fetch("/api/admin/photo-stock/save", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tenant_id: tenantId,
          request_id: requestId.current,
          mode: applyMode,
          items,
        }),
      });
      const body = (await response.json()) as { error?: string; batch_id?: string; duplicate?: boolean };
      if (!response.ok) {
        setError(body.error || "Stock could not be saved.");
        return;
      }
      setSavedBatch(body.batch_id ?? null);
      setSavedNote(body.duplicate ? "This stock update was already saved." : "Stock saved. You can undo this update if it was a mistake.");
      onSaved();
    } catch {
      setError("Stock could not be saved. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function undo() {
    if (!savedBatch) return;
    setBusy(true);
    setError(null);
    try {
      const response = await fetch("/api/admin/photo-stock/undo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tenant_id: tenantId, batch_id: savedBatch }),
      });
      const body = (await response.json()) as { error?: string };
      if (!response.ok) {
        setError(body.error || "The stock update could not be undone.");
        return;
      }
      setSavedBatch(null);
      setSavedNote("The last photo stock update was undone.");
      onSaved();
    } catch {
      setError("The stock update could not be undone.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mb-6">
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          className="rounded-full border border-brown/25 bg-[#FFFBF3] px-5 py-2.5 text-sm font-medium text-brown hover:border-brown/50 transition-colors"
        >
          {open ? "Close photo update" : "Update stock from a photo"}
        </button>
        <p className="text-sm text-brown-soft">Read a written list, or count stock from a photo. Nothing is saved until you confirm.</p>
      </div>

      {open && (
        <div className="photo-stock-panel mt-4 rounded-2xl border border-brown/18 bg-[#FFFBF3] p-5 sm:p-6">
          <div className="flex flex-col gap-4">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-brown-soft">Photo stock update</p>
              <h3 className="font-display text-xl mt-1">Choose the kind of photo</h3>
            </div>
            <div className="grid sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => { setMode("list"); resetReview(); }}
                className={"rounded-xl border px-4 py-3 text-left transition-colors " + (mode === "list" ? "border-brown bg-white" : "border-brown/15 bg-transparent")}
              >
                <span className="block text-sm font-medium">Written list, delivery note, or invoice</span>
                <span className="block text-xs text-brown-soft mt-1">Reads the product names and quantities written on the page.</span>
              </button>
              <button
                type="button"
                onClick={() => { setMode("stock"); resetReview(); }}
                className={"rounded-xl border px-4 py-3 text-left transition-colors " + (mode === "stock" ? "border-brown bg-white" : "border-brown/15 bg-transparent")}
              >
                <span className="block text-sm font-medium">Photo of the actual stock</span>
                <span className="block text-xs text-brown-soft mt-1">Identifies egg trays, water cases, and bottles, and estimates the count.</span>
              </button>
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => cameraRef.current?.click()}
                disabled={busy}
                className="rounded-full bg-brown px-5 py-2.5 text-sm font-medium text-cream disabled:opacity-60"
              >
                Take a photo
              </button>
              <button
                type="button"
                onClick={() => uploadRef.current?.click()}
                disabled={busy}
                className="rounded-full border border-brown/25 px-5 py-2.5 text-sm font-medium disabled:opacity-60"
              >
                Upload a photo
              </button>
              <input
                ref={cameraRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                capture="environment"
                className="sr-only"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  event.target.value = "";
                  if (file) void scan(file);
                }}
              />
              <input
                ref={uploadRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="sr-only"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  event.target.value = "";
                  if (file) void scan(file);
                }}
              />
            </div>

            {busy && <p className="text-sm text-brown-soft photo-stock-pulse">Reading the photo…</p>}
            {error && <p role="alert" className="rounded-xl border border-amber-800/20 bg-amber-50 px-4 py-3 text-sm text-amber-950">{error}</p>}
            {preview && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={preview} alt="Photo chosen for the stock update" className="max-h-48 w-auto rounded-xl border border-brown/10 object-contain" />
            )}

            {lines && lines.length > 0 && (
              <div className="space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
                  <div>
                    <h4 className="font-display text-lg">Review before saving</h4>
                    <p className="text-sm text-brown-soft">Correct the product or quantity, or remove a line. Stock changes only when you save.</p>
                  </div>
                  {flagged > 0 && (
                    <p className="text-sm text-amber-900">{flagged} {flagged === 1 ? "line needs" : "lines need"} a check</p>
                  )}
                </div>

                <div className="space-y-3">
                  {lines.map((line) => (
                    <div key={line.key} className={"rounded-xl border px-3 py-3 " + (line.unmatched || line.uncertain ? "border-amber-700/30 bg-amber-50/70" : "border-brown/12 bg-white")}>
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                        <p className="text-xs text-brown-soft">Read as: {line.readAs}</p>
                        {(line.unmatched || !line.catalogItemId) && <span className="text-xs font-medium text-amber-900">Not matched to a product</span>}
                        {!line.unmatched && line.uncertain && <span className="text-xs font-medium text-amber-900">Please check this line</span>}
                      </div>
                      {line.note && <p className="text-xs text-brown-soft mb-2">{line.note}</p>}
                      <div className="grid sm:grid-cols-[1fr_8rem_auto] gap-2">
                        <label className="block">
                          <span className="sr-only">Product</span>
                          <select
                            value={line.catalogItemId}
                            onChange={(event) => updateLine(line.key, { catalogItemId: event.target.value, unmatched: event.target.value === "" })}
                            className="w-full rounded-lg border border-brown/20 bg-white px-3 py-2 text-sm"
                          >
                            <option value="">Choose a product</option>
                            {options.map((item) => (
                              <option key={item.id} value={item.id}>
                                {item.name}{item.stock_qty == null ? "" : " · now " + item.stock_qty}
                              </option>
                            ))}
                          </select>
                        </label>
                        <label className="block">
                          <span className="sr-only">Quantity</span>
                          <input
                            inputMode="numeric"
                            value={line.quantity}
                            onChange={(event) => updateLine(line.key, { quantity: event.target.value.replace(/[^0-9]/g, "") })}
                            placeholder="Qty"
                            className="w-full rounded-lg border border-brown/20 bg-white px-3 py-2 text-sm"
                          />
                        </label>
                        <button
                          type="button"
                          onClick={() => setLines((current) => (current ?? []).filter((item) => item.key !== line.key))}
                          className="text-sm underline text-brown-soft"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                <fieldset className="space-y-2">
                  <legend className="text-sm font-medium">How should these quantities be saved?</legend>
                  <label className="flex items-start gap-2 text-sm">
                    <input type="radio" name="photo-stock-apply" checked={applyMode === "add"} onChange={() => setApplyMode("add")} />
                    <span>Add these quantities to the stock already on the board</span>
                  </label>
                  <label className="flex items-start gap-2 text-sm">
                    <input type="radio" name="photo-stock-apply" checked={applyMode === "replace"} onChange={() => setApplyMode("replace")} />
                    <span>Replace the current count with these quantities</span>
                  </label>
                </fieldset>

                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => void save()}
                    disabled={busy || Boolean(savedBatch)}
                    className="rounded-full bg-accent px-5 py-2.5 text-sm font-medium text-brown disabled:opacity-60"
                  >
                    Save reviewed stock
                  </button>
                  {savedBatch && (
                    <button type="button" onClick={() => void undo()} disabled={busy} className="rounded-full border border-brown/25 px-5 py-2.5 text-sm font-medium">
                      Undo this update
                    </button>
                  )}
                </div>
                {savedNote && <p className="text-sm text-emerald-900">{savedNote}</p>}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
