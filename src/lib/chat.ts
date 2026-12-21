
/**
 * Product Q&A chatbot brain.
 *
 * Default (free, no API key): a keyword/intent responder that answers ONLY from src/config/site.ts.
 * Optional: if OPENAI_API_KEY is set, /api/chat asks OpenAI instead, with the same site.ts facts as context.
 */
import { site, formatPrice, waLink } from "@/config/site";

export type ChatAction = { label: string; href: string; kind: "order" | "whatsapp" | "link" };
export type ChatReply = { reply: string; actions: ChatAction[]; topics: string[]; source: "rules" | "openai" };

const c = site.contact;
const WA_DISPLAY = c.phone;

const productLines = () =>
  site.products.items.map((p) => "• " + p.name + (p.unit ? " (" + p.unit + ")" : "") + ": " + formatPrice(p.price) + ". " + p.description).join("\n");

const faq = (needle: string) => site.faq.items.find((f) => f.q.toLowerCase().includes(needle) || f.a.toLowerCase().includes(needle))?.a;

const actions = {
  order: (): ChatAction => ({ label: "Order now", href: "#order", kind: "order" }),
  whatsapp: (): ChatAction => ({ label: "Chat on WhatsApp", href: waLink(), kind: "whatsapp" }),
  track: (): ChatAction => ({ label: "My Orders", href: "/orders", kind: "link" }),
};

type Topic = { id: string; words: RegExp; answer: () => string; actions?: (keyof typeof actions)[] };

const topics: Topic[] = [
  {
    id: "water",
    words: /\b(water|kabudho|springs?|maji|500\s?ml|5\s?l|5\s?litres?|18\s?l|18\s?litres?|dispenser|bottles?|refill|sports cap)\b/,
    answer: () => {
      const waterItems = site.products.items
        .filter((p) => p.category === "water")
        .map((p) => "• " + p.name + (p.unit ? " (" + p.unit + ")" : "") + ": " + formatPrice(p.price) + ". " + p.description)
        .join("\n");
      return "We deliver Kabudho Springs natural spring water across Nairobi on Wednesdays and Saturdays:\n" + waterItems + "\n" + site.water.note;
    },
    actions: ["order"],
  },
  {
    id: "prices",
    words: /\b(prices?|pricing|costs?|how much|bei|ngapi|rates?|ksh|trays?|half tray|full tray|products?|buy|dozen)\b/,
    answer: () => "Here are our prices:\n" + productLines() + "\nBrown or white shells cost the same.",
    actions: ["order"],
  },
  {
    id: "delivery",
    words: /\b(deliver|delivers|delivery|deliveries|fees?|areas?|where do you (go|deliver)|westlands|kilimani|kileleshwa|lavington|karen|runda|ruaka|gigiri|parklands|ngong|kiambu town|ruiru|nairobi)\b/,
    answer: () => {
      const where = faq("where do you deliver");
      const fee = faq("delivery fee");
      return [where && "Delivery areas: " + where, fee && "Delivery fees: " + fee].filter(Boolean).join("\n");
    },
    actions: ["order"],
  },
  {
    id: "days",
    words: /\b(days?|when|times?|hours|schedule|wednesday|saturday|eat)\b/,
    answer: () => c.hours,
  },
  {
    id: "fresh",
    words: /\b(fresh|freshness|how old)\b/,
    answer: () => faq("fresh") ?? "",
  },
  {
    id: "payment",
    words: /\b(pay|payment|payments|paying|m-?pesa|mpesa|cash|lipa|card)\b/,
    answer: () => faq("pay") ?? ("You can reach us on WhatsApp " + WA_DISPLAY + " to arrange payment."),
  },
  {
    id: "bulk",
    words: /\b(bulk|wholesale|caf[eé]s?|restaurants?|hotels?|bakery|bakeries|business|large orders?|big orders?|shops?|supply|supplies)\b/,
    answer: () => {
      const full = site.products.items.find((p) => p.id === "tray");
      return "We supply families, cafés and bakers." + (full ? " " + full.name + " (" + full.unit + ") is " + formatPrice(full.price) + ": " + full.description : "") + " For regular or larger orders, message us on WhatsApp " + WA_DISPLAY + " and we'll confirm quantities and delivery.";
    },
    actions: ["whatsapp"],
  },
  {
    id: "farm",
    words: /\b(where (is|are) (the |your )?farm|farm (located|location)|located|location|limuru|visit|story|about|who are you|hens|chickens|pasture|kienyeji)\b/,
    answer: () => site.name + " is in " + (c.address.street ?? c.address.locality) + ", " + c.address.locality + ". " + site.intro.text + "\n" + site.about.paragraphs.join(" "),
  },
  {
    id: "order",
    words: /\b(order|ordering|how do i (order|buy)|place an order|purchase|checkout)\b/,
    answer: () => "You can order right here on the site: fill in the order form (tap \"Order now\") and press \"Place order\". You'll get an Order ID straight away, and you can follow your pending orders under My Orders (/orders). Prefer WhatsApp? You can also message us at " + WA_DISPLAY + " instead. We'll confirm your order and the delivery fee before delivery day.",
    actions: ["order", "track", "whatsapp"],
  },
  {
    id: "track",
    words: /\b(track|tracking|where('?s| is) my order|my orders?|order status|status of my order|ord-)/,
    answer: () => "You can check your orders on the My Orders page (/orders). Orders you placed on this device appear there automatically with their live status (Order received, Confirmed, Out for delivery, Delivered). On another device, enter your Order ID and the phone number you ordered with. For help, message us on WhatsApp at " + WA_DISPLAY + ".",
    actions: ["track", "whatsapp"],
  },
  {
    id: "contact",
    words: /\b(contact|whatsapp|phone|call|number|email|reach|talk to (a|someone)|human)\b/,
    answer: () => "You can reach " + site.name + " on WhatsApp or by phone at " + WA_DISPLAY + ", or by email at " + c.email + ". " + c.hours,
    actions: ["whatsapp"],
  },
  {
    id: "shells",
    words: /\b(brown|white|shells?|yolks?)\b/,
    answer: () => faq("brown or white") ?? "Brown or white, same price.",
  },
  {
    id: "returns",
    words: /\b(returns?|trays? back|empty trays?|recycl)/,
    answer: () => faq("return") ?? "",
  },
  {
    id: "greeting",
    words: /^(hi|hello|hey|sasa|habari|niaje|jambo|good (morning|afternoon|evening))\b/,
    answer: () => "Hello! I can help with farm egg trays, Kabudho Springs water (500 ml, 5 L, 18 L), delivery areas and fees, payment and how to order. What would you like to know?",
  },
  {
    id: "thanks",
    words: /\b(thanks|thank you|asante)\b/,
    answer: () => "You're welcome! If you'd like to order, tap \"Order now\" or message us on WhatsApp.",
    actions: ["order"],
  },
];

const normalise = (s: string) => s.toLowerCase().replace(/\s+/g, " ").trim();

/** Rule-based answer built only from site.ts. Handles several topics in one question. */
export function answerFromSite(message: string): ChatReply {
  const q = normalise(message).slice(0, 500);
  let hits = topics.filter((t) => t.words.test(q) && t.answer());
  // "where is the farm in Limuru" is about the farm, not delivery, unless delivery words appear
  // "which days do you deliver?" asks about timing; the areas answer already states the days
  if (hits.some((t) => t.id === "days") && !/\b(fees?|areas?|cost|charge|where)\b/.test(q)) hits = hits.filter((t) => t.id !== "delivery");
  // "do you sell chickens?" is not answered by the farm story
  if (/\b(sell|buy|sale)\b/.test(q)) hits = hits.filter((t) => t.id !== "farm" || /\b(where|located|location|story|about)\b/.test(q));
  if (hits.some((t) => t.id === "farm") && !/\b(deliver|delivers|delivery|fees?|areas?)\b/.test(q)) hits = hits.filter((t) => t.id !== "delivery");
  // water price questions already list all Kabudho Springs prices; don't repeat them via the general prices topic unless eggs/trays were also asked
  if (hits.some((t) => t.id === "water") && !/\b(eggs?|trays?|dozen|half tray|full tray)\b/.test(q)) hits = hits.filter((t) => t.id !== "prices");
  // "where is my order?" / "track my order" is about tracking, not how to order
  if (hits.some((t) => t.id === "track")) hits = hits.filter((t) => t.id !== "order");
  // greetings/thanks only count when nothing else matched
  if (hits.some((t) => t.id !== "greeting" && t.id !== "thanks")) hits = hits.filter((t) => t.id !== "greeting" && t.id !== "thanks");

  if (!hits.length) {
    return {
      reply: "I'm not sure about that one, sorry. I can help with egg trays, Kabudho Springs water prices, delivery areas and fees, delivery days, payment and ordering. For anything else, message " + site.name + " on WhatsApp at " + WA_DISPLAY + " and we'll reply.",
      actions: [actions.whatsapp(), actions.order()],
      topics: [],
      source: "rules",
    };
  }
  const acts: ChatAction[] = [];
  for (const t of hits) for (const k of t.actions ?? []) { const a = actions[k](); if (!acts.some((x) => x.label === a.label)) acts.push(a); }
  return { reply: hits.map((t) => t.answer()).join("\n\n"), actions: acts, topics: hits.map((t) => t.id), source: "rules" };
}

/** Facts from site.ts, used as the system prompt when OpenAI is configured. */
export function siteFacts(): string {
  return [
    "Farm: " + site.name + ". Tagline: " + site.tagline + ".",
    "Location: " + [c.address.street, c.address.locality, c.address.region].filter(Boolean).join(", ") + ". " + site.intro.text,
    "Story: " + site.about.paragraphs.join(" "),
    "Products:\n" + productLines(),
    "Delivery areas: " + site.order.areas.join(", ") + ".",
    "Delivery days: " + site.order.deliveryDays.join(", ") + ". Hours: " + c.hours,
    "FAQ:\n" + site.faq.items.map((f) => "Q: " + f.q + "\nA: " + f.a).join("\n"),
    "Contact: WhatsApp/phone " + c.phone + ", email " + c.email + ".",
    "How to order: customers order right on the website with the order form and get an Order ID. They can track pending orders on the My Orders page (/orders), or message on WhatsApp " + c.phone + " as an alternative.",
  ].join("\n\n");
}

export async function askOpenAI(message: string, history: { role: "user" | "assistant"; content: string }[] = []): Promise<ChatReply | null> {
  const key = process.env.OPENAI_API_KEY;
  if (!key) return null;
  try {
    const r = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: "Bearer " + key },
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL || "gpt-4o-mini",
        temperature: 0.2,
        max_tokens: 350,
        messages: [
          {
            role: "system",
            content: "You are the friendly assistant for " + site.name + ". Answer ONLY from the facts below, briefly and warmly. Never invent prices, areas, dates or policies. If the answer is not in the facts, say you're not sure and suggest messaging the farm on WhatsApp at " + c.phone + ".\n\nFACTS:\n" + siteFacts(),
          },
          ...history.slice(-6),
          { role: "user", content: message.slice(0, 500) },
        ],
      }),
      signal: AbortSignal.timeout(12000),
    });
    if (!r.ok) return null;
    const j = (await r.json()) as { choices?: { message?: { content?: string } }[] };
    const text = j.choices?.[0]?.message?.content?.trim();
    if (!text) return null;
    return { reply: text, actions: [actions.order(), actions.whatsapp()], topics: [], source: "openai" };
  } catch {
    return null;
  }
}
