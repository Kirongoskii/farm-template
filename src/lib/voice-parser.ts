import type { CatalogItem, DeliveryZone } from "@/lib/tenant-types";

export type VoiceAction =
  | {
      id: string;
      kind: "stock";
      mode: "set" | "add";
      catalogItemId: string;
      itemName: string;
      currentQty: number;
      qty: number;
      rawClause: string;
    }
  | {
      id: string;
      kind: "expense";
      category: string;
      description: string;
      amountKes: number;
      rawClause: string;
    }
  | {
      id: string;
      kind: "sale";
      catalogItemId: string;
      itemName: string;
      qty: number;
      unitPriceKes: number;
      customerName: string;
      customerPhone: string;
      zoneId: string | null;
      zoneName: string;
      rawClause: string;
    };

export const EXPENSE_CATEGORIES = [
  "Feed",
  "Fuel & Delivery",
  "Packaging",
  "Labour",
  "Water & Utilities",
  "Other",
] as const;

function norm(s: string): string {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function parseNumberToken(raw: string): number | null {
  const cleaned = raw.replace(/,/g, "").trim();
  const n = Number(cleaned);
  return Number.isFinite(n) && n >= 0 ? Math.round(n) : null;
}

function matchCatalogItem(clause: string, catalog: CatalogItem[]): CatalogItem | null {
  const c = norm(clause);
  let best: { item: CatalogItem; score: number } | null = null;

  for (const item of catalog) {
    const nameN = norm(item.name);
    const skuN = norm(item.sku.replace(/-/g, " "));
    let score = 0;

    if (c.includes(nameN)) score += 100;
    if (skuN && c.includes(skuN)) score += 80;

    // Specific friendly aliases for eggs & water
    const hasHalf = /\bhalf\b|\b15\b/.test(c);
    const hasWeekly = /\bweekly\b|\bsubscription\b|\bsub\b/.test(c);
    const hasFull = /\bfull\b|\b30\b/.test(c);
    const hasTray = /\btray\b|\btrays\b|\begg\b|\beggs\b/.test(c);
    const has500 = /\b500\s*ml\b|\b500ml\b|\bcase\b|\bsmall\s*water\b/.test(c);
    const has5l = /\b5\s*l\b|\b5l\b|\b5\s*litre\b|\b5\s*liter\b/.test(c);
    const has18l = /\b18\s*l\b|\b18l\b|\bdispenser\b|\brefill\b/.test(c);

    if (hasHalf && nameN.includes("half")) score += 60;
    if (hasWeekly && nameN.includes("weekly")) score += 60;
    if (hasFull && nameN.includes("full")) score += 60;
    if (has500 && (nameN.includes("500") || skuN.includes("500"))) score += 65;
    if (has5l && (nameN.includes("5 l") || nameN.includes("5l") || skuN.includes("5l"))) score += 65;
    if (has18l && (nameN.includes("18") || nameN.includes("dispenser"))) score += 65;

    // Generic "trays" without half/weekly defaults to full tray
    if (hasTray && !hasHalf && !hasWeekly && nameN.includes("full") && nameN.includes("tray")) {
      score += 35;
    }

    // Token overlap fallback
    const words = nameN.split(" ").filter((w) => w.length >= 3);
    for (const w of words) {
      if (c.includes(w)) score += 10;
    }

    if (score > 15 && (!best || score > best.score)) {
      best = { item, score };
    }
  }
  return best?.item ?? null;
}

function matchZone(clause: string, zones: DeliveryZone[]): DeliveryZone | null {
  const c = norm(clause);
  for (const z of zones) {
    const zn = norm(z.name);
    if (!zn) continue;
    if (c.includes(zn)) return z;
    const firstWord = zn.split(" ")[0];
    if (firstWord && firstWord.length >= 4 && c.includes(firstWord)) return z;
  }
  return null;
}

function inferExpenseCategory(clause: string): string {
  const c = norm(clause);
  if (/\b(feed|mash|layers|chick|maize|bran|supplement|vet|medicine|vaccine)\b/.test(c)) return "Feed";
  if (/\b(fuel|petrol|diesel|rider|boda|delivery|transport|fare|matatu)\b/.test(c)) return "Fuel & Delivery";
  if (/\b(tray|trays|carton|box|crate|label|seal|bottle|packaging|bag)\b/.test(c)) return "Packaging";
  if (/\b(salary|wage|staff|worker|casual|labour|labor|helper)\b/.test(c)) return "Labour";
  if (/\b(water|power|electric|kplc|token|rent|internet|wifi|airtime)\b/.test(c)) return "Water & Utilities";
  return "Other";
}

function extractPhone(clause: string): string {
  const m = clause.match(/(?:\+?254|0)[\s-]*[17]\d(?:[\s-]*\d){7}/);
  return m ? m[0].replace(/[\s-]+/g, "") : "";
}

function titleCase(s: string): string {
  return s
    .trim()
    .split(/\s+/)
    .map((w) => (w ? w[0].toUpperCase() + w.slice(1).toLowerCase() : ""))
    .join(" ");
}

/**
 * Parse natural spoken or typed Kenyan farm updates into structured actions
 * (stock counts, expenses, and walk-in/phone sales) for one-tap review.
 */
export function parseVoiceCommand(
  transcript: string,
  catalog: CatalogItem[],
  zones: DeliveryZone[]
): VoiceAction[] {
  const cleaned = transcript.trim();
  if (!cleaned) return [];

  // Split into clauses on sentence punctuation, commas (not inside numbers like 4,500), semicolons, or conjunctions
  const protectedNums = cleaned.replace(/(\d),(\d{3})\b/g, "$1$2");
  const rawClauses = protectedNums
    .split(/(?:[.!?;]+|,\s+|\s+(?:and|also|then|plus)\s+)/i)
    .map((c) => c.trim())
    .filter((c) => c.length >= 3);

  const actions: VoiceAction[] = [];
  let seq = 0;

  for (const clause of rawClauses) {
    const lower = clause.toLowerCase();

    // 1. Expense detection ("spent 4500 on layers mash", "paid 1200 for fuel", "expense 3000 ...")
    const expenseMatch =
      clause.match(/\b(?:spent|paid|bought|expense|cost)\s+(?:ksh\.?|kes\.?|sh\.?)?\s*(\d{2,7})\s*(?:ksh|kes|sh|bob)?\s*(?:on|for)?\s*(.*)/i) ??
      clause.match(/\b(?:ksh\.?|kes\.?)\s*(\d{2,7})\s+(?:on|for)\s+(.*)/i);

    if (expenseMatch) {
      const amt = parseNumberToken(expenseMatch[1]);
      if (amt && amt > 0) {
        const descRaw = (expenseMatch[2] || "").replace(/^(?:on|for)\s+/i, "").trim();
        actions.push({
          id: `va-${++seq}`,
          kind: "expense",
          category: inferExpenseCategory(clause),
          description: descRaw ? titleCase(descRaw) : inferExpenseCategory(clause),
          amountKes: amt,
          rawClause: clause,
        });
        continue;
      }
    }

    // 2. Sale / order detection ("sold 12 full trays to Grace in Karen", "order 5 half trays for John")
    const isSale = /\b(?:sold|sale|order|ordered|delivered|supplied)\b/i.test(lower);
    if (isSale) {
      const item = matchCatalogItem(clause, catalog);
      const qtyMatch = clause.match(/\b(?:sold|sale|order|ordered|delivered|supplied)\s+(\d{1,4})\b/i) ?? clause.match(/\b(\d{1,4})\b/);
      const qty = qtyMatch ? parseNumberToken(qtyMatch[1]) : 1;
      if (item && qty && qty > 0) {
        const zone = matchZone(clause, zones);
        const phone = extractPhone(clause);
        let customerName = "Walk-in Customer";
        const custMatch = clause.match(/\b(?:to|for)\s+([a-zA-Z][a-zA-Z'. -]{1,32}?)(?:\s+(?:in|at|from|07|01|\+254|254)|$)/i);
        if (custMatch && custMatch[1].trim()) {
          const candidate = custMatch[1].trim();
          // Don't treat a zone name alone as a person name if it matches the zone
          if (!zone || norm(candidate) !== norm(zone.name)) {
            customerName = titleCase(candidate);
          }
        }
        actions.push({
          id: `va-${++seq}`,
          kind: "sale",
          catalogItemId: item.id,
          itemName: item.name,
          qty,
          unitPriceKes: item.price_kes,
          customerName,
          customerPhone: phone || "0700000000",
          zoneId: zone?.id ?? null,
          zoneName: zone?.name ?? "Farm Gate / Walk-in",
          rawClause: clause,
        });
        continue;
      }
    }

    // 3. Stock update detection ("68 full trays left", "add 20 full trays", "set half trays to 35", "5l water 40")
    const item = matchCatalogItem(clause, catalog);
    if (item) {
      const isAdd = /\b(?:add|added|collected|harvested|received|restock|restocked|plus)\b/i.test(lower);
      // Avoid grabbing "500" from "500 ml", "5" from "5 L", "18" from "18 L"
      const strippedUnits = clause
        .replace(/\b500\s*ml\b/gi, "")
        .replace(/\b5\s*(?:l|litre|litres|liter|liters)\b/gi, "")
        .replace(/\b18\s*(?:l|litre|litres|liter|liters)\b/gi, "");
      const numMatches = [...strippedUnits.matchAll(/\b(\d{1,4})\b/g)];
      const qty = numMatches.length > 0 ? parseNumberToken(numMatches[numMatches.length - 1][1]) : null;
      if (qty !== null) {
        actions.push({
          id: `va-${++seq}`,
          kind: "stock",
          mode: isAdd ? "add" : "set",
          catalogItemId: item.id,
          itemName: item.name,
          currentQty: item.stock_qty ?? 0,
          qty,
          rawClause: clause,
        });
        continue;
      }
    }
  }

  return actions;
}
