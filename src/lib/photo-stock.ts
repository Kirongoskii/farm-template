export type ScanMode = "list" | "stock";

export type CatalogMatchItem = {
  id: string;
  name: string;
  sku: string | null;
  unit: string | null;
  stock_qty: number | null;
};

export type ReadLine = {
  name: string;
  quantity: number | null;
  confidence: "high" | "medium" | "low";
  note: string | null;
};

export type ReviewLine = {
  readAs: string;
  quantity: number | null;
  catalogItemId: string | null;
  matchedName: string | null;
  confidence: "high" | "medium" | "low";
  uncertain: boolean;
  unmatched: boolean;
  note: string | null;
};

const ALIASES: { test: RegExp; sku: string }[] = [
  { test: /half\s*tray|15\s*eggs/i, sku: "half-tray" },
  { test: /weekly\s*tray|subscription/i, sku: "weekly-tray" },
  { test: /full\s*tray|30\s*eggs|egg\s*tray/i, sku: "full-tray" },
  { test: /500\s*ml|case of 12|water case/i, sku: "water-500ml" },
  { test: /\b5\s*l\b|5\s*litre|family bottle/i, sku: "water-5l" },
  { test: /18\s*l\b|18\s*litre|dispenser/i, sku: "water-18l" },
];

function normalize(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

export function matchCatalogItem(readAs: string, catalog: CatalogMatchItem[]): CatalogMatchItem | null {
  const text = normalize(readAs);
  if (!text) return null;

  for (const alias of ALIASES) {
    if (alias.test.test(readAs)) {
      const found = catalog.find((item) => item.sku === alias.sku);
      if (found) return found;
    }
  }

  let best: { item: CatalogMatchItem; score: number } | null = null;
  for (const item of catalog) {
    const name = normalize(item.name);
    if (!name) continue;
    if (text === name || name.includes(text) || text.includes(name)) {
      return item;
    }
    const words = text.split(" ").filter((w) => w.length > 2);
    const hits = words.filter((w) => name.includes(w)).length;
    const score = words.length ? hits / words.length : 0;
    if (score >= 0.6 && (!best || score > best.score)) best = { item, score };
  }
  return best?.item ?? null;
}

export function toReviewLines(lines: ReadLine[], catalog: CatalogMatchItem[]): ReviewLine[] {
  return lines.slice(0, 40).map((line) => {
    const match = matchCatalogItem(line.name, catalog);
    const quantity = line.quantity != null && Number.isFinite(line.quantity) ? Math.max(0, Math.round(line.quantity)) : null;
    const unmatched = !match;
    const uncertain = unmatched || quantity == null || line.confidence !== "high";
    return {
      readAs: line.name.slice(0, 120),
      quantity,
      catalogItemId: match?.id ?? null,
      matchedName: match?.name ?? null,
      confidence: line.confidence,
      uncertain,
      unmatched,
      note: line.note,
    };
  });
}

export function parseWrittenList(text: string): ReadLine[] {
  const lines: ReadLine[] = [];
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.replace(/[.]{2,}/g, " ").replace(/\s+/g, " ").trim();
    if (!line || line.length < 3) continue;
    if (/stock list|delivery note|invoice|meadowlay/i.test(line) && !/\d/.test(line)) continue;
    const match = line.match(/^(.*?)(\d{1,6})\s*(?:trays?|cases?|bottles?|pcs|pieces|units?)?\s*$/i);
    if (!match) {
      if (/[a-z]/i.test(line)) {
        lines.push({ name: line.slice(0, 120), quantity: null, confidence: "low", note: "No quantity was read on this line." });
      }
      continue;
    }
    const name = match[1].replace(/[-:–—]+$/g, "").trim();
    const quantity = Number(match[2]);
    if (!name) continue;
    lines.push({
      name: name.slice(0, 120),
      quantity: Number.isFinite(quantity) ? quantity : null,
      confidence: "medium",
      note: null,
    });
  }
  return lines;
}

export function detectImageType(bytes: Uint8Array): "image/jpeg" | "image/png" | "image/webp" | null {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "image/jpeg";
  if (bytes.length >= 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return "image/png";
  if (
    bytes.length >= 12 &&
    bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 &&
    bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50
  ) return "image/webp";
  return null;
}

export function visionConfigured(): boolean {
  return Boolean(process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || process.env.OPENAI_API_KEY);
}

function extractJson(text: string): unknown {
  const fenced = text.match(/\{[\s\S]*\}/);
  if (!fenced) return null;
  try {
    return JSON.parse(fenced[0]);
  } catch {
    return null;
  }
}

function normalizeModelLines(payload: unknown): ReadLine[] {
  if (!payload || typeof payload !== "object") return [];
  const items = (payload as { items?: unknown }).items;
  if (!Array.isArray(items)) return [];
  const lines: ReadLine[] = [];
  for (const item of items) {
    if (!item || typeof item !== "object") continue;
    const row = item as { name?: unknown; quantity?: unknown; confidence?: unknown; note?: unknown };
    const name = typeof row.name === "string" ? row.name.trim() : "";
    if (!name) continue;
    let quantity: number | null = null;
    if (typeof row.quantity === "number" && Number.isFinite(row.quantity)) quantity = row.quantity;
    if (typeof row.quantity === "string" && row.quantity.trim() !== "" && Number.isFinite(Number(row.quantity))) {
      quantity = Number(row.quantity);
    }
    const confidence = row.confidence === "high" || row.confidence === "medium" || row.confidence === "low" ? row.confidence : "low";
    lines.push({
      name,
      quantity,
      confidence,
      note: typeof row.note === "string" ? row.note.slice(0, 180) : null,
    });
  }
  return lines;
}

function promptFor(mode: ScanMode, catalog: CatalogMatchItem[]): string {
  const names = catalog.map((item) => `- ${item.name}${item.unit ? ` (${item.unit})` : ""}`).join("\n");
  const task =
    mode === "list"
      ? "Read the written stock list, delivery note, or invoice in the photo. Return each product line and the quantity written beside it."
      : "Look at the physical stock in the photo. Identify products and estimate how many sellable units are visible. Count trays, cases, or bottles as the catalog sells them, not individual eggs.";
  return `${task}
Only report products you can actually see. If a quantity is unreadable or you cannot count it, set quantity to null. Never invent a count.
Use confidence high, medium, or low.
Catalog:
${names}
Return JSON only, with this shape:
{"items":[{"name":"product name as read","quantity":12,"confidence":"high","note":null}]}`;
}

export async function readPhotoWithVision(
  bytes: Uint8Array,
  mime: string,
  mode: ScanMode,
  catalog: CatalogMatchItem[]
): Promise<ReadLine[]> {
  const prompt = promptFor(mode, catalog);
  const base64 = Buffer.from(bytes).toString("base64");
  const geminiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;
  if (geminiKey) {
    const model = process.env.GEMINI_VISION_MODEL || "gemini-2.0-flash";
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": geminiKey },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }, { inline_data: { mime_type: mime, data: base64 } }] }],
          generationConfig: { temperature: 0, responseMimeType: "application/json" },
        }),
        signal: AbortSignal.timeout(25000),
      }
    );
    if (!response.ok) throw new Error("vision_failed");
    const body = (await response.json()) as { candidates?: { content?: { parts?: { text?: string }[] } }[] };
    const text = body.candidates?.[0]?.content?.parts?.map((part) => part.text ?? "").join("\n") ?? "";
    return normalizeModelLines(extractJson(text));
  }

  const openaiKey = process.env.OPENAI_API_KEY;
  if (openaiKey) {
    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${openaiKey}` },
      body: JSON.stringify({
        model: process.env.OPENAI_VISION_MODEL || "gpt-4o-mini",
        temperature: 0,
        response_format: { type: "json_object" },
        messages: [
          {
            role: "user",
            content: [
              { type: "text", text: prompt },
              { type: "image_url", image_url: { url: `data:${mime};base64,${base64}` } },
            ],
          },
        ],
      }),
      signal: AbortSignal.timeout(25000),
    });
    if (!response.ok) throw new Error("vision_failed");
    const body = (await response.json()) as { choices?: { message?: { content?: string } }[] };
    return normalizeModelLines(extractJson(body.choices?.[0]?.message?.content ?? ""));
  }

  throw new Error("vision_unavailable");
}
