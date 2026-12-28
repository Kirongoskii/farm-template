import { NextResponse } from "next/server";
import path from "node:path";
import { createWorker } from "tesseract.js";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import {
  detectImageType,
  parseWrittenList,
  readPhotoWithVision,
  toReviewLines,
  visionConfigured,
  type CatalogMatchItem,
  type ReadLine,
  type ScanMode,
} from "@/lib/photo-stock";


const MAX_BYTES = 4 * 1024 * 1024;
const WINDOW_MS = 10 * 60 * 1000;
const MAX_SCANS = 12;
const hits = new Map<string, number[]>();

function limited(userId: string): boolean {
  const now = Date.now();
  const recent = (hits.get(userId) ?? []).filter((time) => now - time < WINDOW_MS);
  if (recent.length >= MAX_SCANS) {
    hits.set(userId, recent);
    return true;
  }
  recent.push(now);
  hits.set(userId, recent);
  return false;
}

async function readWrittenList(bytes: Uint8Array): Promise<ReadLine[]> {
  const worker = await createWorker("eng", 1, { langPath: path.join(process.cwd(), "ocr"), cachePath: "/tmp", gzip: false });
  try {
    const result = await worker.recognize(Buffer.from(bytes));
    return parseWrittenList(result.data.text ?? "");
  } finally {
    await worker.terminate();
  }
}

export async function POST(req: Request) {
  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.json({ error: "The stock board is not available yet." }, { status: 503 });
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Please sign in to read a photo." }, { status: 401 });
  }

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return NextResponse.json({ error: "Please choose a photo and try again." }, { status: 400 });
  }

  const tenantId = String(form.get("tenant_id") ?? "").trim();
  const mode = String(form.get("mode") ?? "").trim() as ScanMode;
  const file = form.get("photo");
  if (!tenantId || (mode !== "list" && mode !== "stock") || !(file instanceof File)) {
    return NextResponse.json({ error: "Choose a photo and what kind of photo it is." }, { status: 400 });
  }

  const { data: membership } = await supabase
    .from("tenant_members")
    .select("id")
    .eq("tenant_id", tenantId)
    .eq("user_id", user.id)
    .maybeSingle();
  if (!membership) {
    return NextResponse.json({ error: "You do not have access to this stock board." }, { status: 403 });
  }

  if (limited(user.id)) {
    return NextResponse.json({ error: "Too many photos just now. Please wait a few minutes and try again." }, { status: 429 });
  }

  if (file.size <= 0 || file.size > MAX_BYTES) {
    return NextResponse.json({ error: "Please use a photo smaller than 4 MB." }, { status: 413 });
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  const mime = detectImageType(bytes);
  if (!mime) {
    return NextResponse.json({ error: "Please use a JPG, PNG, or WEBP photo." }, { status: 415 });
  }

  const { data: catalogRows, error: catalogError } = await supabase
    .from("catalog_items")
    .select("id, name, sku, unit, stock_qty")
    .eq("tenant_id", tenantId)
    .order("sort_order")
    .order("name");
  if (catalogError) {
    return NextResponse.json({ error: "The product list could not be loaded." }, { status: 500 });
  }
  const catalog = (catalogRows ?? []) as CatalogMatchItem[];

  try {
    let lines: ReadLine[] = [];
    let reader: "vision" | "written" = "written";

    if (visionConfigured()) {
      lines = await readPhotoWithVision(bytes, mime, mode, catalog);
      reader = "vision";
    } else if (mode === "list") {
      lines = await readWrittenList(bytes);
      reader = "written";
    } else {
      return NextResponse.json(
        {
          error: "Counting stock from a photo is not switched on yet. You can still photograph a written stock list, or enter counts by hand.",
          code: "stock_photo_unavailable",
        },
        { status: 503 }
      );
    }

    const review = toReviewLines(lines, catalog);
    return NextResponse.json(
      {
        ok: true,
        mode,
        reader,
        items: review,
        catalog: catalog.map((item) => ({
          id: item.id,
          name: item.name,
          unit: item.unit,
          stock_qty: item.stock_qty,
        })),
        empty: review.length === 0,
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch {
    return NextResponse.json({ error: "The photo could not be read. Please try another photo, or enter the counts by hand." }, { status: 502 });
  }
}
