import { site, siteUrl } from "@/config/site";
import { isAdminAuthed } from "@/lib/admin-auth";
import { sendWebhook, webhookConfigured, webhookSigned } from "@/lib/webhook";

/** POST /api/admin/webhook-test: send a webhook.test event to AUTOMATION_WEBHOOK_URL. Admin sign-in required when ADMIN_PASSWORD is set. */
export async function POST() {
  if (!site.features.adminDashboard) return Response.json({ error: "Disabled" }, { status: 404 });
  if (!(await isAdminAuthed())) return Response.json({ error: "Sign in required" }, { status: 401 });
  if (!webhookConfigured()) return Response.json({ ok: false, configured: false, error: "AUTOMATION_WEBHOOK_URL is not set" }, { status: 400 });
  const result = await sendWebhook("webhook.test", {
    message: "Test event from " + site.name + " admin. If you see this in n8n, the webhook is connected.",
    adminUrl: siteUrl + "/admin",
  });
  return Response.json({ ok: result.sent, configured: true, signed: webhookSigned(), status: result.status ?? null, error: result.sent ? undefined : result.error ?? "The webhook did not accept the event" }, { status: result.sent ? 200 : 502, headers: { "Cache-Control": "no-store" } });
}
