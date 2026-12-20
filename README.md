# Farm website template (Next.js + TypeScript + Tailwind)

A reusable one-page website for farms and food producers, built from the Meadowlay Farm site.
Everything a client sees (name, colours, fonts, contact details, WhatsApp, products and prices, reviews, FAQ, SEO) comes from **one file: `src/config/site.ts`**. Swap that file and the photos and you have a new client site.

The demo content is **Meadowlay Farm**, a fictional pasture-raised egg farm.

**Stack:** Next.js 16 (App Router, Turbopack), React 19, TypeScript, Tailwind CSS 4, ESLint, three.js (3D), Lenis (smooth scroll). No external runtime requests: fonts, photos, video and 3D models are all self-hosted.

---

## 1. Run it

You need Node.js 20.9 or newer.

```bash
npm install
npm run dev        # http://localhost:3000, live reload
npm run build      # production build (also type-checks)
npm start          # serve the production build
npm run lint       # ESLint
```

## 2. What's inside

```
src/
  config/site.ts            ← the ONLY file you must edit per client (content, colours, fonts, flags)
  app/
    layout.tsx              fonts, theme colours, nav, footer, WhatsApp button, JSON-LD, metadata, Vercel Analytics + Speed Insights
    page.tsx                the section order of the home page
    globals.css             Tailwind theme + styles for the hero, liquid glass and the 3D carton
    api/enquiry/route.ts    POST handler for the order form (optional server-side validation and logging)
    sitemap.ts, robots.ts   generated from siteUrl (site.url in site.ts)
    manifest.ts             web manifest (name, theme colour, icons)
    icon.svg, favicon.ico   favicon (egg mark)
    apple-icon.png          iPhone/iPad home-screen icon
  components/
    layout/                 Navbar (mobile menu), Footer, WhatsAppButton, SmoothScroll, LiquidFilter
    ui/                     Button / ButtonLink, Section + SectionHeading, Photo (next/image), Reveal
    sections/               Hero (video background + 3D hen), Intro, Products + ProductCard, About (story),
                            Gallery, Process (delivery steps), Testimonials, Faq, OrderSection + OrderForm
    carton/                 the scroll-pinned 3D egg carton (CartonStage) and its static fallback
    three/                  three.js engines: carton-engine.js, hen-engine.js, shared asset loader
    seo/JsonLd.tsx          schema.org LocalBusiness
  lib/                      seo.ts (Metadata API: canonical, Open Graph, Twitter cards), enquiry.ts (shared validation), scroll.ts, order-bus.ts
  fonts/                    self-hosted .woff2 files (loaded with next/font/local)
public/
  media/                    photos, hero video, hen model, HDRI
  og.jpg                    social share image (1200×630, under 300 KB for WhatsApp previews)
  icon-192.png, icon-512.png  manifest icons
```

### Components at a glance
| Component | What it does |
| --- | --- |
| **Navbar** | Fixed liquid-glass bar; turns solid after the hero; below 1000 px the links move into a menu sheet (Esc closes it). |
| **Footer** | Big wordmark, products, links, contact, social, credits. |
| **Button / ButtonLink** | Variants `accent`, `dark`, `outline`, `outline-light`, `link`, `link-light`; sizes `sm`, `md`, `lg`. |
| **Section / SectionHeading** | Consistent spacing; tones `light`, `dark`, `accent`; eyebrow + serif heading with italic half. |
| **Hero** | Full-height, looping background video with a poster image, optional 3D hen, CTAs and three quick facts. |
| **CartonSection** | The signature 3D egg carton that comes apart as you scroll, then the "pick your eggs" card. |
| **Products / ProductCard** | Cards with image, price, unit and an "Order" button that preselects the product in the form. |
| **About** | Story text and photo, big-number stats, a quote and a second photo. |
| **Gallery** | Mosaic on desktop, swipeable strip on phones. |
| **Process** | Numbered steps (delivery / how it works) on a dark background. |
| **Testimonials, Faq** | Review cards; FAQ uses `<details>` so it works without JavaScript. |
| **OrderForm** | Client-side validation, honeypot spam trap, estimated total, saves the order on the site and shows a confirmation with the Order ID. WhatsApp copy is optional. |
| **WhatsAppButton** | Floating wa.me button; hides at the very top and while the 3D carton fills the screen. |
| **SEO** | Metadata API (title, description, canonical, Open Graph, Twitter), `sitemap.xml`, `robots.txt`, JSON-LD LocalBusiness. |

## 3. Make a new client site (step by step)

1. **Copy the template.** On GitHub click **Use this template** (or `git clone https://github.com/Kirongoskii/farm-template client-name`), then `cd client-name && npm install`.
2. **Edit `src/config/site.ts`:**
   - `name`, `shortName`, `tagline`, and `url` (the client's real domain, or the `*.vercel.app` address, with no trailing slash; used for canonical URLs, Open Graph, the sitemap, robots.txt and JSON-LD).
   - `currency`: for Kenya use `{ code: "KES", locale: "en-KE" }`, and set `locale: "en_KE"`.
   - `theme.colors`: five colours (`cream` background, `brown` text and dark sections, `brownSoft`, `accent`, `accentHover`). Pick an accent that dark text reads well on.
   - `contact`: phone, **`whatsapp` in wa.me format** (country code + number, digits only, e.g. `254712345678`), the default WhatsApp message, email, address, hours.
   - `nav`, `social`, `hero`, `intro`, `products.items` (id, name, description, price, unit, image), `about`, `process`, `gallery`, `testimonials`, `faq`, `order.areas` (the client's delivery areas).
   - `seo`: title, description, keywords, `ogImage`, `ogImageAlt` and `businessType` (a schema.org type such as `Farm`, `Store`, `Bakery`, `Restaurant`).
   - `footer.note` and `footer.credits`: delete the "fictional brand" note and keep credits for any photos and models you still use.
3. **Swap the images** in `public/media/` (keep the file names or update the paths in `site.ts`). WebP at about 1600 px wide works well. Replace `public/og.jpg` with a 1200×630 share image (keep it **under 300 KB**, or WhatsApp may skip the preview) and `src/app/icon.svg` with the client's mark. If you change `icon.svg`, also regenerate `src/app/favicon.ico`, `src/app/apple-icon.png` (180×180), `public/icon-192.png` and `public/icon-512.png`, for example at https://realfavicongenerator.net.
4. **Hero video:** replace `public/media/hero-loop.mp4` (muted, about 10 s, 720p, under 3 MB) and `hero-poster.webp` (its first frame).
5. **3D on or off:** in `features`:
   - `carton3d: false` replaces the scroll-pinned 3D carton with a still image and the order card. Turn it off for anyone who doesn't sell eggs, or reuse the section with a photo of their product (`carton.fallbackImage`).
   - `hen3d: false` removes the 3D hen; the hero shows the sharp video instead.
   - `smoothScroll`, `whatsappButton`, `chatbot` and `adminDashboard` toggle Lenis, the floating WhatsApp button, the chat and `/admin`.
   - When the carton is on, its lid label, captions and callouts come from `carton` in `site.ts`.
6. **Fonts (optional):** put new `.woff2` files in `src/fonts/` and change the paths in the three `localFont(...)` calls at the top of `site.ts`. Free fonts: https://github.com/fontsource/font-files or Google Fonts' GitHub repo.
7. **Sections:** reorder or remove them in `src/app/page.tsx`. If you remove one, also remove its link from `nav`.
8. **Orders are placed on the site (WhatsApp is optional):** when a customer submits the order form, it sends `POST /api/enquiry`, which saves the order (Supabase in production, server memory in local demo mode) and returns it with a generated Order ID (`ORD-...`). The page stays put and shows a confirmation card with the Order ID (tap to copy), the order summary, **Track my orders** (goes to `/orders`), an optional **Send copy on WhatsApp** and **Place another order**. WhatsApp never opens by itself. It stays available through the floating button, the footer and the **Or order on WhatsApp instead** links near the form.
   - Set `contact.whatsapp` to the client's number in wa.me format (digits only, e.g. `254712345678`). Every WhatsApp button and link on the site uses it.
   - Set `contact.phone` to the number people should call (shown as written).
   - Set `order.deliveryDays` to the client's delivery days.
   - The WhatsApp copy message is built in `src/lib/whatsapp-order.ts`.
   - **/orders (My Orders):** buyers see the orders placed on their device (saved in `localStorage` as `meadowlay_my_orders`) with live status: Order received, Confirmed, Out for delivery, Delivered (or Cancelled). They can also look up an order from another device with its Order ID and phone number. The lookup (`POST /api/orders/lookup`) only returns an order when **both** the ID and the phone match (07../01.. and 2547../2541.. count as the same number), never lists orders, and is not locked by `ADMIN_PASSWORD`. `/orders` is `noindex` and disallowed in `robots.txt`.
   - When the farm updates an order's status in `/admin`, the buyer sees the new status on `/orders`.
9. **SEO and analytics check:** after deploying, open `/sitemap.xml`, `/robots.txt`, `/og.jpg` and `/manifest.webmanifest` on the live site, and paste the link into WhatsApp to see the preview. Check the structured data at https://search.google.com/test/rich-results. To see visitor numbers, turn on **Web Analytics** and **Speed Insights** in the Vercel project (Analytics and Speed Insights tabs); the site already includes both scripts.
10. Run `npm run build && npm run lint`, check it at phone and laptop sizes with `npm start`, then commit and push to a new GitHub repo.

## 4. Chatbot and admin order dashboard

Both are free out of the box (no API keys needed) and can be switched off in `src/config/site.ts` with `features.chatbot` and `features.adminDashboard`.

### Product Q&A chatbot

- An **Ask us** button sits at the bottom left of every page (the WhatsApp button stays bottom right, so they never overlap). It opens a chat panel with a welcome message and four starter questions: tray prices, Nairobi delivery areas & fees, how to pay, and ordering on WhatsApp.
- Answers come from `POST /api/chat` (`src/app/api/chat/route.ts`). By default it uses a free keyword responder in `src/lib/chat.ts` that answers **only from `site.ts`**: prices, delivery areas and fees, delivery days and hours, payment, bulk/café orders, where the farm is, how to order, contact details, shell colours and tray returns. Questions that touch several topics get a combined answer. Anything outside the farm's info gets a polite fallback with a WhatsApp link.
- **Optional AI answers:** set `OPENAI_API_KEY` in Vercel → Settings → Environment Variables (and optionally `OPENAI_MODEL`, default `gpt-4o-mini`) to let OpenAI answer instead, with the `site.ts` facts as its instructions. If OpenAI fails, the free responder answers. This is not free, so leave it unset for the demo.
- For a new client, the chatbot picks up the new content automatically because it reads `site.ts`.

### Admin order dashboard (`/admin`)

- `/admin` lists orders with KPI cards (total orders, pending/new, total trays, estimated revenue in KSh), status filters (All, New, Confirmed, Out for delivery, Delivered, Cancelled), search by name, phone or area, a status dropdown on each order, a **Message on WhatsApp** button that opens a pre-filled confirmation to the customer's phone, and **Export CSV**.
- Every order sent from the order form is recorded through `POST /api/orders`. `POST /api/enquiry` also records orders.
- **Demo mode (default):** without Supabase, the dashboard starts with 5 sample orders marked **Demo**, kept in server memory. Orders placed on the site are also saved in the customer's browser (`localStorage`), and `/admin` merges them in, so an order placed on a phone shows up in `/admin` on that same phone even if Vercel handles the request on another server. Status changes are remembered in the browser too. Demo storage is fine for showing the dashboard; use Supabase for a real client.
- **Locking the page:** by default `/admin` opens without a password and shows a "Demo mode" banner. Set `ADMIN_PASSWORD` in Vercel environment variables to require a password. Sign-in sets an httpOnly cookie. Never put the password in the code.
- **Supabase (permanent storage):** create a free Supabase project, run `supabase/schema.sql` in its SQL Editor, then add `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` (Project Settings → API) to the Vercel environment variables and redeploy. The dashboard then reads and writes the `orders` table. Keep the service role key secret; it is only used on the server.
- `/admin` is excluded in `robots.txt` and marked `noindex`.

## 5. Automations (signed webhooks + n8n)

The site can send signed events to n8n or another automation tool. Set `AUTOMATION_WEBHOOK_URL` (the n8n Production webhook URL) and, recommended, `AUTOMATION_WEBHOOK_SECRET` in Vercel environment variables, then redeploy. Without the URL nothing is sent.

- Events: `order.created` (new order), `order.status_changed` (status changed in `/admin`) and `webhook.test` (the **Send test event** button). Each request has `X-Origin-Event`, and `X-Origin-Signature: sha256=<HMAC>` when the secret is set.
- A slow or offline webhook never breaks an order or status update (errors are caught, about 4 second timeout).
- `/admin` shows an **Automations** badge: **Webhook connected** or **Not configured — set AUTOMATION_WEBHOOK_URL**.
- Three ready-to-import n8n workflows for Kenyan farms are in `automations/n8n/`: new order to Google Sheets + owner alert, delivery updates + rider run sheet, and daily digest + weekly reorder reminders. See `automations/README.md` for setup.

## 6. Deploy to Vercel

1. Push the project to GitHub.
2. Go to https://vercel.com/new, choose **Import Git Repository**, and pick the repo. Vercel detects Next.js; keep the defaults (build `next build`, output automatic).
3. Add any environment variables the form needs (for example `RESEND_API_KEY`), then click **Deploy**.
4. Add the client's domain under **Project → Settings → Domains** and set `url` in `site.ts` to it.
   Turn on **Analytics → Enable** (Web Analytics) and **Speed Insights → Enable** in the project so visits and performance are recorded.
5. Every push to `main` deploys to production, and every other branch or PR gets a preview link.

The CLI works too: `npm i -g vercel`, then `vercel` for a preview and `vercel --prod` for production.

## 7. Notes

- **Reduced motion:** the hen, the carton, the hero video, smooth scrolling and the reveals all still run when the operating system reports reduced motion (as Windows does when "Animation effects" is off). This is deliberate; don't add `prefers-reduced-motion` checks that stop them.
- **Smoothness (kept from Meadowlay v14):** the carton follows the scroll with a critically damped spring, adds springy secondary motion (eggs wobble and settle, the lid lands with a bounce), redraws shadows only when something moves, and drops to a lower resolution while moving on slow GPUs, then draws a sharp frame when it stops.
- **Client-only 3D:** the hen and the carton load with `next/dynamic` and `ssr: false`. The page renders the static carton (image + order card) first, then swaps in the 3D. If WebGL isn't available, the static version stays.
- **Debug hook:** `window.__farmCarton.setQ(0.5)` pins the carton at a scroll position (`setQ(null)` releases it). `window.__hen` exposes the hen.
- Next.js 16 here runs with `cacheComponents`. Values that change on every render (like `new Date()`) can't be used in server components without `"use cache"` or a Suspense boundary.

## Credits

See [CREDITS.md](CREDITS.md). The 3D hen is "Hen" by vinish.dev, licensed **CC BY 4.0**. Keep the credit in the footer (`footer.credits`) whenever the hen is on.
