import { validateEnquiry, type Enquiry } from "@/lib/enquiry";
import { productById } from "@/config/site";

/**
 * POST /api/enquiry: optional logging for the order form, which sends the order to WhatsApp
 * (wa.me link built in the browser). The form does not wait for this route and ignores failures.
 * Validates again on the server, logs the enquiry and returns { ok: true }.
 *
 * TODO (per client): deliver the enquiry somewhere real. Options:
 *  - Email: send with Resend / Nodemailer (put the API key in a Vercel env var, never in the code).
 *  - Database: insert into a Supabase "enquiries" table (SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY env vars).
 *  - WhatsApp Business API / a Slack or Telegram webhook for instant alerts.
 */
export async function POST(req: Request) {
  let body: Partial<Enquiry>;
  try {
    body = (await req.json()) as Partial<Enquiry>;
  } catch {
    return Response.json({ ok: false, error: "Invalid JSON" }, { status: 400 });
  }
  // honeypot filled in: pretend it worked, drop it
  if (body.company) return Response.json({ ok: true });

  const errors = validateEnquiry(body);
  if (Object.keys(errors).length) return Response.json({ ok: false, errors }, { status: 422 });

  const product = productById(body.productId!);
  const enquiry = {
    receivedAt: new Date().toISOString(),
    name: body.name!.trim(),
    phone: body.phone!.trim(),
    email: body.email?.trim() || null,
    product: product?.name,
    option: body.option || null,
    quantity: Number(body.quantity),
    area: body.area,
    address: body.address?.trim() || null,
    message: body.message?.trim() || null,
    deliveryDay: body.deliveryDay || null,
    contactVia: body.contactVia,
  };
  console.log("[enquiry]", JSON.stringify(enquiry));
  // TODO: send the email / save to Supabase here (see the note above).
  return Response.json({ ok: true });
}
