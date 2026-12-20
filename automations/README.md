# Farm automations (signed webhooks + n8n templates)

The farm website can send signed events to an automation tool such as [n8n](https://n8n.io) (free self-hosted, or n8n Cloud). This folder has three ready-to-import n8n workflows made for Kenyan farms.

## 1. How the website sends events

Code: `src/lib/webhook.ts`.

| Env var (Vercel → Settings → Environment Variables) | Required? | What it does |
| --- | --- | --- |
| `AUTOMATION_WEBHOOK_URL` | Optional | Where events are POSTed, e.g. the n8n **Production URL** of a Webhook node. If it is not set, nothing is sent. |
| `AUTOMATION_WEBHOOK_SECRET` | Optional, recommended | A long random string. When set, each request carries `X-Origin-Signature: sha256=<HMAC-SHA256 of the raw body>` so n8n can check the event really came from the site. |

After adding or changing env vars, redeploy.

Events:

| Event | Sent when | Body |
| --- | --- | --- |
| `order.created` | A buyer places an order (`POST /api/enquiry`), or an order is recorded through `POST /api/orders` | `{ event, sentAt, siteName, trackingUrl, order }` |
| `order.status_changed` | The farm changes an order's status in `/admin` (`PATCH /api/orders/[id]`), only if the status actually changed | `{ event, sentAt, siteName, trackingUrl, previousStatus, newStatus, order }` |
| `webhook.test` | Someone clicks **Send test event** in `/admin` | `{ event, sentAt, siteName, trackingUrl, message, adminUrl }` |

Headers: `Content-Type: application/json`, `X-Origin-Event: <event>`, and `X-Origin-Signature` when the secret is set.

`trackingUrl` is the site's `/orders` page, where buyers follow their orders. `order` is the full saved order (`id`, `name`, `phone`, `productName`, `quantity`, `total`, `area`, `deliveryDay`, `status`, ...).

Sending never breaks the site: failures are caught, and each request gives up after about 4 seconds. A slow or offline n8n never stops an order or a status update.

In `/admin` the **Automations** badge shows **Webhook connected** or **Not configured — set AUTOMATION_WEBHOOK_URL**. When connected, **Send test event** sends a `webhook.test` event. The test endpoint (`POST /api/admin/webhook-test`) needs the admin sign-in whenever `ADMIN_PASSWORD` is set.

## 2. The three n8n templates

| File | What it does |
| --- | --- |
| `n8n/01-farm-new-order-sheets-and-alert.json` | **New order → Google Sheets + owner alert.** Webhook `POST /farm-order-created` → keeps only `order.created` → formats KSh amounts, Nairobi estate, trays (half tray = 0.5) → adds a row to Google Sheets and sends the owner an alert. |
| `n8n/02-farm-delivery-updates-and-rider-sheet.json` | **Delivery updates + rider run sheet.** Branch A: Webhook `POST /farm-status-changed` → switch on `confirmed` / `out_for_delivery` / `delivered` → buyer message with the Order ID and `/orders` link → send to the customer. Branch B: Wednesdays and Saturdays at 7:00 AM EAT → reads pending orders (`new`, `confirmed`) from Supabase `public.orders` → groups them by delivery area into a rider run sheet → sends it to the rider/owner. |
| `n8n/03-farm-daily-digest-and-weekly-reorder.json` | **Daily digest + weekly reorder reminders.** Branch A: daily at 8:00 PM EAT → today's orders, trays, KSh revenue and pending count → nightly owner summary. Branch B: Fridays at 10:00 AM EAT → buyers from the last 14 days (one message per phone) → polite Saturday reorder reminder with the site link. |

All schedules use the workflow timezone `Africa/Nairobi`.

## 3. Setup for a farm client (Origin Technologies)

1. **n8n:** open **Workflows → Import from File** and choose a JSON file. Repeat for each template.
2. **Webhook URL:** open the Webhook node, copy its **Production URL**, and set it as `AUTOMATION_WEBHOOK_URL` in Vercel. Generate a long random `AUTOMATION_WEBHOOK_SECRET` and set it too. Redeploy.
   - The site sends all events to **one** URL. Workflow 01 ignores events other than `order.created`. To also run workflow 02's status branch, either add an HTTP Request node after workflow 01's Webhook node that forwards every event to workflow 02's Production URL, or copy workflow 02's status branch into workflow 01 and route on `{{ $json.body.event }}`.
3. **Credentials and placeholders:**
   - Google Sheets node: connect Google credentials and replace `YOUR_GOOGLE_SHEET_ID`. Make a tab named `Orders`.
   - Supabase HTTP nodes: replace `YOUR-PROJECT-REF` and `SUPABASE_SERVICE_ROLE_KEY_PLACEHOLDER`. Prefer an n8n Header Auth credential so the key is not saved in the node. Never put the service role key in the website code.
   - "Send ..." nodes are HTTP Request placeholders. Replace each with **Send Email** (SMTP/Gmail) or a WhatsApp provider request (WhatsApp Cloud API, Twilio). The message text is in `alertMessage`, `customerMessage`, `riderSheet`, `digestMessage` or `reminderMessage`.
   - Update the website links in the Code nodes to the client's domain.
4. **Test:** activate the workflow, then in `/admin` click **Send test event**. Place a test order and change its status to see the real events.
5. **Signature check (optional):** in n8n, compute HMAC-SHA256 of the raw request body with the shared secret and compare it with `X-Origin-Signature` (without the `sha256=` prefix).
6. Only send reminders to customers who agreed to receive them.
