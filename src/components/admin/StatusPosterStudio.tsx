"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { formatKes, type CatalogItem, type DeliveryZone } from "@/lib/tenant-types";

type ThemeId = "harvest" | "espresso" | "springs";
type RatioId = "status" | "square";

interface ThemePalette {
  id: ThemeId;
  name: string;
  bg: string;
  bgAccent: string;
  cardBg: string;
  cardBorder: string;
  ink: string;
  muted: string;
  accent: string;
  accentInk: string;
  pillBg: string;
  pillInk: string;
}

const THEMES: Record<ThemeId, ThemePalette> = {
  harvest: {
    id: "harvest",
    name: "Warm Harvest",
    bg: "#FAF5EC",
    bgAccent: "#F2E7D5",
    cardBg: "#FFFFFF",
    cardBorder: "#E5D7C3",
    ink: "#2B1A10",
    muted: "#6F5848",
    accent: "#F3A81D",
    accentInk: "#2B1A10",
    pillBg: "#2B1A10",
    pillInk: "#FAF5EC",
  },
  espresso: {
    id: "espresso",
    name: "Dark Roast Luxury",
    bg: "#1F130B",
    bgAccent: "#2E1D12",
    cardBg: "#2A1A10",
    cardBorder: "#4A3121",
    ink: "#FAF5EC",
    muted: "#C8B6A4",
    accent: "#F3A81D",
    accentInk: "#1F130B",
    pillBg: "#F3A81D",
    pillInk: "#1F130B",
  },
  springs: {
    id: "springs",
    name: "Kabudho Springs",
    bg: "#F4F8FC",
    bgAccent: "#E6F0F9",
    cardBg: "#FFFFFF",
    cardBorder: "#CFE0F0",
    ink: "#0C355E",
    muted: "#476582",
    accent: "#1B6BB5",
    accentInk: "#FFFFFF",
    pillBg: "#0C355E",
    pillInk: "#FFFFFF",
  },
};

function drawRoundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.trim().split(/\s+/);
  const lines: string[] = [];
  let line = "";
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = w;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

export default function StatusPosterStudio({
  tenantName,
  whatsappNumber,
  catalog,
  zones,
  onNotify,
}: {
  tenantName: string;
  whatsappNumber: string | null;
  catalog: CatalogItem[];
  zones: DeliveryZone[];
  onNotify: (msg: string) => void;
}) {
  const availableItems = useMemo(
    () => catalog.filter((c) => c.is_available && (c.stock_qty === null || c.stock_qty > 0)),
    [catalog]
  );

  const [themeId, setThemeId] = useState<ThemeId>("harvest");
  const [ratio, setRatio] = useState<RatioId>("status");
  const [headline, setHeadline] = useState("Fresh Morning Harvest");
  const [promoBadge, setPromoBadge] = useState("Same-day & scheduled Nairobi delivery");
  const [deliveryLine, setDeliveryLine] = useState(() => {
    const topZones = zones
      .filter((z) => z.is_active)
      .slice(0, 4)
      .map((z) => z.name);
    return topZones.length > 0
      ? `Delivering to ${topZones.join(", ")} & nearby estates`
      : "Delivering across Nairobi & Kiambu";
  });
  const [showStockCounts, setShowStockCounts] = useState(true);
  const [selectedIds, setSelectedIds] = useState<string[]>(() =>
    availableItems.slice(0, 5).map((i) => i.id)
  );
  const [copiedCaption, setCopiedCaption] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const chosenItems = useMemo(() => {
    const picked = catalog.filter((c) => selectedIds.includes(c.id));
    return (picked.length > 0 ? picked : availableItems).slice(0, 6);
  }, [catalog, selectedIds, availableItems]);

  const orderUrl =
    typeof window !== "undefined"
      ? window.location.origin.replace(/^https?:\/\//, "")
      : "farm-template-origin-technologies1.vercel.app";

  const fullOrderUrl =
    typeof window !== "undefined"
      ? window.location.origin
      : "https://farm-template-origin-technologies1.vercel.app";

  const todayLabel = useMemo(() => {
    try {
      return new Intl.DateTimeFormat("en-KE", {
        timeZone: "Africa/Nairobi",
        weekday: "long",
        day: "numeric",
        month: "short",
      }).format(new Date());
    } catch {
      return "Today";
    }
  }, []);

  // Render high-resolution poster onto canvas whenever controls change
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const W = 1080;
    const H = ratio === "status" ? 1920 : 1080;
    canvas.width = W;
    canvas.height = H;

    const t = THEMES[themeId];
    const pad = ratio === "status" ? 84 : 64;

    // 1. Background
    ctx.fillStyle = t.bg;
    ctx.fillRect(0, 0, W, H);

    // Subtle editorial corner glow
    const grad = ctx.createRadialGradient(W * 0.88, H * 0.1, 40, W * 0.88, H * 0.1, 560);
    grad.addColorStop(0, t.bgAccent);
    grad.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // Top thin accent bar
    ctx.fillStyle = t.accent;
    ctx.fillRect(0, 0, W, 16);

    let y = ratio === "status" ? 110 : 72;

    // 2. Brand header + Date pill
    ctx.fillStyle = t.muted;
    ctx.font = "600 28px Inter, system-ui, sans-serif";
    ctx.fillText(tenantName.toUpperCase(), pad, y);

    // Date pill on right
    const dateText = todayLabel.toUpperCase();
    ctx.font = "600 22px ui-monospace, SFMono-Regular, monospace";
    const dateW = ctx.measureText(dateText).width + 44;
    drawRoundRect(ctx, W - pad - dateW, y - 34, dateW, 48, 24);
    ctx.fillStyle = t.pillBg;
    ctx.fill();
    ctx.fillStyle = t.pillInk;
    ctx.fillText(dateText, W - pad - dateW + 22, y - 2);

    // Editorial rule
    y += 38;
    ctx.strokeStyle = t.cardBorder;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(pad, y);
    ctx.lineTo(W - pad, y);
    ctx.stroke();

    // 3. Headline
    y += ratio === "status" ? 112 : 76;
    ctx.fillStyle = t.ink;
    ctx.font = `600 ${ratio === "status" ? 86 : 62}px Georgia, "Times New Roman", serif`;
    const headLines = wrapText(ctx, headline || "Fresh Morning Harvest", W - pad * 2);
    for (const hl of headLines.slice(0, 2)) {
      ctx.fillText(hl, pad, y);
      y += ratio === "status" ? 96 : 68;
    }

    // Promo pill
    if (promoBadge.trim()) {
      y += ratio === "status" ? 6 : 0;
      ctx.font = "600 26px Inter, system-ui, sans-serif";
      const badgeW = Math.min(W - pad * 2, ctx.measureText(promoBadge.trim()).width + 52);
      drawRoundRect(ctx, pad, y - 34, badgeW, 54, 27);
      ctx.fillStyle = t.accent;
      ctx.fill();
      ctx.fillStyle = t.accentInk;
      ctx.fillText(promoBadge.trim(), pad + 26, y + 2);
      y += ratio === "status" ? 66 : 44;
    }

    // 4. Live Stock & Price Cards
    const itemsToDraw = chosenItems.slice(0, ratio === "status" ? 6 : 4);
    const cardGap = ratio === "status" ? 24 : 16;
    const footerReserve = ratio === "status" ? 310 : 185;
    const availH = H - y - footerReserve;
    const cardH = Math.min(
      ratio === "status" ? 156 : 112,
      Math.max(88, Math.floor((availH - cardGap * Math.max(0, itemsToDraw.length - 1)) / Math.max(1, itemsToDraw.length)))
    );

    for (const item of itemsToDraw) {
      drawRoundRect(ctx, pad, y, W - pad * 2, cardH, 28);
      ctx.fillStyle = t.cardBg;
      ctx.fill();
      ctx.strokeStyle = t.cardBorder;
      ctx.lineWidth = 2;
      ctx.stroke();

      // Item name
      ctx.fillStyle = t.ink;
      ctx.font = `600 ${ratio === "status" ? 36 : 30}px Georgia, serif`;
      ctx.fillText(item.name, pad + 34, y + (cardH > 120 ? 64 : 48));

      // Subtitle / live stock
      ctx.fillStyle = t.muted;
      ctx.font = `500 ${ratio === "status" ? 25 : 21}px Inter, system-ui, sans-serif`;
      const stockText =
        showStockCounts && item.stock_qty !== null
          ? item.stock_qty <= 15
            ? `Only ${item.stock_qty} left today · ${item.unit}`
            : `${item.stock_qty} available today · ${item.unit}`
          : `Fresh in stock · ${item.unit}`;
      ctx.fillText(stockText, pad + 34, y + (cardH > 120 ? 110 : 84));

      // Price pill on right
      const priceText = formatKes(item.price_kes);
      ctx.font = `700 ${ratio === "status" ? 38 : 32}px Inter, system-ui, sans-serif`;
      const pw = ctx.measureText(priceText).width;
      ctx.fillStyle = t.ink;
      ctx.fillText(priceText, W - pad - 34 - pw, y + cardH / 2 + 13);

      y += cardH + cardGap;
    }

    // 5. Bottom Delivery + Order CTA Box
    const ctaH = ratio === "status" ? 220 : 140;
    const ctaY = H - pad - ctaH + (ratio === "status" ? 20 : 24);
    drawRoundRect(ctx, pad, ctaY, W - pad * 2, ctaH, 34);
    ctx.fillStyle = t.pillBg;
    ctx.fill();

    ctx.fillStyle = t.accent;
    ctx.font = `600 ${ratio === "status" ? 24 : 20}px ui-monospace, SFMono-Regular, monospace`;
    ctx.fillText("ORDER ONLINE OR ON WHATSAPP", pad + 40, ctaY + (ratio === "status" ? 56 : 42));

    ctx.fillStyle = t.pillInk;
    ctx.font = `600 ${ratio === "status" ? 34 : 26}px Inter, system-ui, sans-serif`;
    const delLines = wrapText(ctx, deliveryLine, W - pad * 2 - 80);
    ctx.fillText(delLines[0] || "Nairobi & Kiambu delivery", pad + 40, ctaY + (ratio === "status" ? 110 : 82));

    ctx.fillStyle = t.pillInk;
    ctx.globalAlpha = 0.85;
    ctx.font = `500 ${ratio === "status" ? 26 : 21}px ui-monospace, SFMono-Regular, monospace`;
    const contactStr = whatsappNumber
      ? `${orderUrl}  ·  ${whatsappNumber}`
      : orderUrl;
    ctx.fillText(contactStr, pad + 40, ctaY + (ratio === "status" ? 166 : 116));
    ctx.globalAlpha = 1;
  }, [themeId, ratio, headline, promoBadge, deliveryLine, showStockCounts, chosenItems, tenantName, whatsappNumber, todayLabel, orderUrl]);

  function toggleItem(id: string) {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }

  function buildCaption() {
    const lines = [
      `🥚 *${tenantName} — ${headline}* (${todayLabel})`,
      "",
      ...chosenItems.map(
        (i) =>
          `• ${i.name} — *${formatKes(i.price_kes)}*` +
          (showStockCounts && i.stock_qty !== null ? ` (${i.stock_qty} left)` : "")
      ),
      "",
      `🚚 ${deliveryLine}`,
      `📲 Order in 30 seconds: ${fullOrderUrl}`,
    ];
    return lines.join("\n");
  }

  function downloadPng() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const link = document.createElement("a");
    link.download = `${tenantName.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${ratio}-poster.png`;
    link.href = canvas.toDataURL("image/png");
    link.click();
    onNotify("High-resolution poster downloaded — ready to post to WhatsApp Status!");
  }

  async function shareNative() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const caption = buildCaption();

    try {
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
      if (blob && typeof navigator !== "undefined" && navigator.share) {
        const file = new File([blob], "harvest-status-poster.png", { type: "image/png" });
        const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
        if (!nav.canShare || nav.canShare({ files: [file] })) {
          await navigator.share({
            title: `${tenantName} — ${headline}`,
            text: caption,
            files: [file],
          });
          onNotify("Poster shared!");
          return;
        }
      }
    } catch {
      // Fall back to download + WhatsApp caption
    }

    downloadPng();
    window.open(`https://wa.me/?text=${encodeURIComponent(caption)}`, "_blank", "noopener,noreferrer");
  }

  async function copyCaption() {
    try {
      await navigator.clipboard.writeText(buildCaption());
      setCopiedCaption(true);
      onNotify("WhatsApp caption copied!");
      setTimeout(() => setCopiedCaption(false), 2000);
    } catch {
      // ignore
    }
  }

  return (
    <section aria-label="WhatsApp Status Poster Studio" className="grid gap-6 lg:grid-cols-[1.05fr_0.95fr] items-start">
      {/* Controls */}
      <div className="rounded-3xl border border-brown/15 bg-white p-5 sm:p-6 shadow-sm space-y-5">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-brown/55">
            WhatsApp Status Poster Studio
          </p>
          <h2 className="font-display text-2xl text-brown mt-0.5">
            Today&apos;s Harvest Poster in One Tap
          </h2>
          <p className="text-xs text-brown/70 mt-1">
            Pulls your live in-stock items and prices automatically. Download or share straight to WhatsApp Status and estate groups.
          </p>
        </div>

        {/* Theme & Format */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <p className="text-xs font-medium text-brown/75 mb-2">Poster Theme</p>
            <div className="flex flex-wrap gap-1.5">
              {(Object.values(THEMES) as ThemePalette[]).map((th) => (
                <button
                  key={th.id}
                  type="button"
                  onClick={() => setThemeId(th.id)}
                  className={
                    "rounded-full px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer " +
                    (themeId === th.id
                      ? "bg-brown text-cream"
                      : "border border-brown/20 bg-cream/60 text-brown hover:bg-cream")
                  }
                >
                  {th.name}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="text-xs font-medium text-brown/75 mb-2">Size</p>
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() => setRatio("status")}
                className={
                  "rounded-full px-3 py-1.5 text-xs font-medium cursor-pointer " +
                  (ratio === "status"
                    ? "bg-brown text-cream"
                    : "border border-brown/20 bg-cream/60 text-brown")
                }
              >
                WhatsApp Status (9:16)
              </button>
              <button
                type="button"
                onClick={() => setRatio("square")}
                className={
                  "rounded-full px-3 py-1.5 text-xs font-medium cursor-pointer " +
                  (ratio === "square"
                    ? "bg-brown text-cream"
                    : "border border-brown/20 bg-cream/60 text-brown")
                }
              >
                Group / Feed (1:1)
              </button>
            </div>
          </div>
        </div>

        {/* Quick headline presets & editable text */}
        <div className="space-y-3">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
              <label className="text-xs font-medium text-brown/75">Headline</label>
              <div className="flex flex-wrap gap-1">
                {["Fresh Morning Harvest", "Saturday Delivery Open", "Limited Trays Left"].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setHeadline(preset)}
                    className="rounded-full bg-cream px-2.5 py-0.5 text-[11px] text-brown/80 hover:bg-yolk/35 cursor-pointer"
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>
            <input
              type="text"
              value={headline}
              onChange={(e) => setHeadline(e.target.value)}
              className="w-full rounded-xl border border-brown/20 bg-cream/50 px-3.5 py-2 text-sm text-brown"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-brown/75 mb-1">Highlight Pill</label>
              <input
                type="text"
                value={promoBadge}
                onChange={(e) => setPromoBadge(e.target.value)}
                placeholder="e.g. Free delivery on 3+ trays"
                className="w-full rounded-xl border border-brown/20 bg-cream/50 px-3 py-2 text-xs text-brown"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-brown/75 mb-1">Delivery Estates Line</label>
              <input
                type="text"
                value={deliveryLine}
                onChange={(e) => setDeliveryLine(e.target.value)}
                className="w-full rounded-xl border border-brown/20 bg-cream/50 px-3 py-2 text-xs text-brown"
              />
            </div>
          </div>
        </div>

        {/* Item picker */}
        <div>
          <div className="flex items-center justify-between gap-2 mb-2">
            <p className="text-xs font-medium text-brown/75">
              Items on Poster ({chosenItems.length} shown)
            </p>
            <label className="inline-flex items-center gap-1.5 text-xs text-brown/80 cursor-pointer">
              <input
                type="checkbox"
                checked={showStockCounts}
                onChange={(e) => setShowStockCounts(e.target.checked)}
              />
              Show live stock counts
            </label>
          </div>
          <div className="grid gap-1.5 sm:grid-cols-2">
            {catalog.map((item) => {
              const checked = selectedIds.includes(item.id);
              const soldOut = !item.is_available || (item.stock_qty !== null && item.stock_qty <= 0);
              return (
                <label
                  key={item.id}
                  className={
                    "flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs cursor-pointer " +
                    (checked ? "border-brown bg-cream/80" : "border-brown/15 bg-white")
                  }
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleItem(item.id)}
                    />
                    <span className="truncate font-medium text-brown">{item.name}</span>
                  </span>
                  <span className="shrink-0 text-[11px] text-brown/65">
                    {soldOut ? "Out" : formatKes(item.price_kes)}
                  </span>
                </label>
              );
            })}
          </div>
        </div>

        {/* Share & Download Actions */}
        <div className="flex flex-wrap gap-2.5 pt-2 border-t border-brown/10">
          <button
            type="button"
            onClick={shareNative}
            className="flex-1 min-w-[160px] rounded-full bg-emerald-700 px-5 py-3 text-sm font-semibold text-white hover:bg-emerald-800 cursor-pointer"
          >
            Share to WhatsApp
          </button>
          <button
            type="button"
            onClick={downloadPng}
            className="flex-1 min-w-[140px] rounded-full bg-yolk px-5 py-3 text-sm font-semibold text-brown hover:brightness-95 cursor-pointer"
          >
            Download PNG
          </button>
          <button
            type="button"
            onClick={copyCaption}
            className="rounded-full border border-brown/20 bg-cream px-4 py-3 text-xs font-medium text-brown hover:bg-brown/5 cursor-pointer"
          >
            {copiedCaption ? "Copied!" : "Copy Caption"}
          </button>
        </div>
      </div>

      {/* Live Preview */}
      <div className="rounded-3xl border border-brown/15 bg-white p-4 sm:p-5 shadow-sm flex flex-col items-center">
        <p className="mb-3 font-mono text-[11px] uppercase tracking-[0.16em] text-brown/55">
          Live Preview ({ratio === "status" ? "1080 × 1920" : "1080 × 1080"})
        </p>
        <div className="w-full max-w-[340px] overflow-hidden rounded-2xl border border-brown/15 shadow-lg">
          <canvas
            ref={canvasRef}
            className="block w-full h-auto"
          />
        </div>
      </div>
    </section>
  );
}
