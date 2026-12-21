/**
 * Site configuration: the one file to edit when you make a new client site.
 *
 * Swap the values below (and the images in /public/media) to rebrand the whole site.
 * Every section, the navigation, the footer, the SEO tags, the sitemap and the
 * JSON-LD LocalBusiness data read from here.
 *
 * Demo content: Meadowlay Farm, a fictional pasture-raised egg farm.
 */
import localFont from "next/font/local";

/* ------------------------------------------------------------------ */
/* Fonts (self-hosted with next/font/local; no Google requests)        */
/* To change a font: drop the .woff2 files in src/fonts and edit the  */
/* paths here. Keep the "variable" names; the CSS uses them.          */
/* ------------------------------------------------------------------ */
export const displayFont = localFont({
  src: [
    { path: "../fonts/fraunces-latin-wght-normal.woff2", weight: "100 900", style: "normal" },
    { path: "../fonts/fraunces-latin-wght-italic.woff2", weight: "100 900", style: "italic" },
  ],
  variable: "--ff-display",
  display: "swap",
  fallback: ["Georgia", "Times New Roman", "serif"],
});

export const bodyFont = localFont({
  src: [{ path: "../fonts/inter-latin-wght-normal.woff2", weight: "100 900", style: "normal" }],
  variable: "--ff-body",
  display: "swap",
  fallback: ["system-ui", "Segoe UI", "Roboto", "sans-serif"],
});

export const monoFont = localFont({
  src: [
    { path: "../fonts/dm-mono-latin-400-normal.woff2", weight: "400", style: "normal" },
    { path: "../fonts/dm-mono-latin-500-normal.woff2", weight: "500", style: "normal" },
  ],
  variable: "--ff-mono",
  display: "swap",
  fallback: ["ui-monospace", "Menlo", "Consolas", "monospace"],
});

/* ------------------------------------------------------------------ */
/* Types                                                              */
/* ------------------------------------------------------------------ */
export type Link = { label: string; href: string };
export type Img = { src: string; alt: string };
export type ProductOption = { id: string; label: string };
export type Product = {
  id: string;
  category: "eggs" | "water";
  name: string;
  description: string;
  price: number;
  /** shown after the price, e.g. "30 eggs" */
  unit?: string;
  /** label for the option selector in the order form (defaults to "Shell" for eggs) */
  optionLabel?: string;
  /** selectable options for this product (defaults to egg shell colours if omitted) */
  options?: ProductOption[];
  image: Img;
  badge?: string;
};
export type Testimonial = { quote: string; name: string; detail?: string };
export type Faq = { q: string; a: string };
export type Stat = { value: string; label: string; detail?: string };
export type Step = { title: string; text: string };

export type SiteConfig = {
  name: string;
  /** a short form for tight spaces (nav on phones, OG site name) */
  shortName: string;
  tagline: string;
  /** production URL, no trailing slash; used for canonical links, the sitemap and OG tags */
  url: string;
  locale: string;
  currency: { code: string; locale: string };
  theme: {
    colors: {
      /** page background */
      cream: string;
      /** main text and dark sections */
      brown: string;
      /** secondary text */
      brownSoft: string;
      /** accent: buttons, the 3D section background */
      accent: string;
      accentHover: string;
    };
  };
  features: {
    /** the scroll-pinned 3D egg carton; false shows a static image and the order card instead */
    carton3d: boolean;
    /** the 3D hen in the hero; false shows only the video */
    hen3d: boolean;
    /** Lenis smooth scrolling */
    smoothScroll: boolean;
    whatsappButton: boolean;
    /** floating product Q&A chat (bottom left) */
    chatbot: boolean;
    /** /admin order dashboard */
    adminDashboard: boolean;
    /** interactive 3D Kabudho Springs water section */
    waterSection: boolean;
  };
  contact: {
    phone: string;
    /** international format, digits only, no + or spaces: used for https://wa.me/<number> */
    whatsapp: string;
    whatsappMessage: string;
    email: string;
    address: { street?: string; locality: string; region: string; country: string; postalCode?: string };
    hours: string;
    /** opening hours in schema.org format, for JSON-LD */
    openingHours?: string[];
    geo?: { lat: number; lng: number };
  };
  nav: Link[];
  cta: Link;
  social: Link[];
  hero: {
    eyebrow: string;
    title: string;
    video: string;
    poster: string;
    primary: Link;
    secondary: Link;
    facts: { label: string; value: string }[];
  };
  intro: { label: string; text: string; link: Link };
  carton: {
    label: string;
    title: string;
    titleEm: string;
    orderTitle: string;
    orderTitleEm: string;
    steps: { label: string; text: string }[];
    /** four callouts around the open carton (the 3D anchor points are fixed) */
    callouts: { title: string; detail: string; side: "left" | "right" }[];
    /** the product ids the order card offers */
    productIds: string[];
    shells: { id: "brown" | "white"; label: string; swatch: string }[];
    orderNote: string;
    /** printed on the 3D carton lid */
    lid: { title: string; subtitle: string; footer: string };
    fallbackImage: Img;
  };
  products: { label: string; title: string; titleEm: string; intro: string; items: Product[] };
  water: {
    id: string;
    label: string;
    brand: string;
    tagline: string;
    title: string;
    titleEm: string;
    intro: string;
    story: string;
    highlights: { label: string; value: string }[];
    productIds: string[];
    note: string;
  };
  about: {
    id: string;
    label: string;
    title: string;
    titleEm: string;
    paragraphs: string[];
    image: Img;
    secondImage: Img;
    quote: { text: string; by: string };
    stats: Stat[];
  };
  process: { id: string; label: string; title: string; titleEm: string; lede: string; image: Img; steps: Step[] };
  gallery: { label: string; title: string; titleEm: string; images: (Img & { caption?: string })[] };
  testimonials: { label: string; title: string; titleEm: string; items: Testimonial[] };
  faq: { label: string; title: string; titleEm: string; items: Faq[] };
  order: {
    label: string; title: string; titleEm: string; intro: string; areas: string[];
    /** choices for "Preferred delivery day" in the order form */
    deliveryDays: string[];
    success: string;
  };
  seo: {
    title: string; description: string; keywords: string[];
    /** 1200x630 share image in /public, shown by WhatsApp, Facebook and X link previews (keep it under 300 KB) */
    ogImage: string;
    ogImageAlt?: string;
    businessType: string;
  };
  footer: { note: string; credits: string };
};

/* ------------------------------------------------------------------ */
/* Content                                                            */
/* ------------------------------------------------------------------ */
export const site: SiteConfig = {
  name: "Meadowlay Farm",
  shortName: "Meadowlay",
  tagline: "Pasture-raised eggs from Limuru, Kiambu",
  /** The live site address, no trailing slash. Change it per client (their domain, or the *.vercel.app address).
   *  Used for canonical URLs, Open Graph, the sitemap, robots.txt and JSON-LD. */
  url: "https://farm-template-origin-technologies1.vercel.app",
  locale: "en_KE",
  currency: { code: "KES", locale: "en-KE" },

  theme: {
    colors: {
      cream: "#FFF7EA",
      brown: "#33220F",
      brownSoft: "#5b4630",
      accent: "#F4A917",
      accentHover: "#ffbb31",
    },
  },

  features: { carton3d: true, hen3d: true, smoothScroll: true, whatsappButton: true, chatbot: true, adminDashboard: true, waterSection: true },

  contact: {
    phone: "+254 113 196 070",
    // Real WhatsApp number for orders (Ian: 0113196070). Replace it with each client's number (digits only, country code first)
    whatsapp: "254113196070",
    whatsappMessage: "Hi Meadowlay Farm, I'd like to order eggs.",
    email: "orders@meadowlayfarm.example",
    address: { street: "Limuru", locality: "Kiambu County", region: "Kenya", country: "KE" },
    hours: "Deliveries Wednesdays and Saturdays, 9 a.m. to 6 p.m. EAT.",
    openingHours: ["We 09:00-18:00", "Sa 09:00-18:00"],
    geo: { lat: -1.107, lng: 36.642 },
  },

  nav: [
    { label: "The eggs", href: "#eggs" },
    { label: "Shop", href: "#products" },
    { label: "Water", href: "/water" },
    { label: "Our story", href: "#story" },
    { label: "Delivery", href: "#delivery" },
    { label: "FAQ", href: "#faq" },
  ],
  cta: { label: "Order", href: "#order" },
  social: [
    { label: "Instagram", href: "https://instagram.com/" },
    { label: "Facebook", href: "https://facebook.com/" },
  ],

  hero: {
    eyebrow: "Pasture-raised eggs · Limuru, Kiambu",
    title: "Eggs from hens who’d rather be outside.",
    video: "/media/hero-loop.mp4",
    poster: "/media/hero-poster.webp",
    primary: { label: "Order eggs", href: "#order" },
    secondary: { label: "See the pasture", href: "#story" },
    facts: [
      { label: "On the farm", value: "1,800 hens" },
      { label: "Out on grass", value: "40 acres" },
      { label: "Laid to doorstep", value: "Under 48 hours" },
    ],
  },

  intro: {
    label: "Since 2009",
    text: "We keep 1,800 hens on 40 acres of grass in the cool hills of Limuru, about 30 km from Nairobi. They go out at first light, eat bugs, clover and a little non-GMO corn, and lay wherever they like, mostly in the nest boxes. We collect twice a day, pack every tray ourselves, and drive it to you.",
    link: { label: "How a day on the farm goes", href: "#story" },
  },

  carton: {
    label: "The eggs",
    title: "A dozen,",
    titleEm: "taken apart.",
    orderTitle: "Pick your",
    orderTitleEm: "dozen.",
    steps: [
      { label: "01 / The carton", text: "Twelve large eggs in a moulded-pulp carton, sold by the tray. Nothing else goes in the box." },
      { label: "02 / The pulp", text: "Each tray is pressed from recycled paper. It goes in the compost or the recycling bin, your pick." },
      { label: "03 / The eggs", text: "Every egg is a little different in size and shade. We think that’s the point." },
    ],
    callouts: [
      { title: "Pasture-raised", detail: "About 90 m² of grass per hen", side: "left" },
      { title: "Collected daily", detail: "7 a.m. and 2 p.m., by hand", side: "right" },
      { title: "Graded large", detail: "At least 680 g to the dozen", side: "right" },
      { title: "Pressed pulp", detail: "Recycled paper, no plastic", side: "right" },
    ],
    productIds: ["half-tray", "tray"],
    shells: [
      { id: "brown", label: "Brown", swatch: "#b07a4c" },
      { id: "white", label: "White", swatch: "#f4ece0" },
    ],
    orderNote: "Same price, brown or white. Delivered across Nairobi on Wednesdays and Saturdays.",
    lid: {
      title: "Meadowlay Farm",
      subtitle: "pasture-raised eggs, Limuru, Kiambu",
      footer: "KEEP COLD  ·  PACKED BY HAND AT THE FARM",
    },
    fallbackImage: {
      src: "/media/carton-exploded.webp",
      alt: "A moulded-pulp carton of a dozen eggs, taken apart: the lid above, twelve eggs floating over the tray.",
    },
  },

  products: {
    label: "Shop",
    title: "Eggs, by the",
    titleEm: "tray.",
    intro: "Brown or white, same price. Every order is packed on delivery morning.",
    items: [
      {
        id: "half-tray",
        category: "eggs",
        name: "Half tray",
        description: "Fifteen pasture-raised eggs in a moulded-pulp tray. Right for a small household.",
        price: 300,
        unit: "15 eggs",
        optionLabel: "Shell",
        image: { src: "/media/carton-exploded.webp", alt: "A carton of twelve eggs" },
      },
      {
        id: "tray",
        category: "eggs",
        name: "Full tray",
        description: "Thirty pasture-raised eggs, the full tray. Best value for families, cafés and bakers.",
        price: 550,
        unit: "30 eggs",
        optionLabel: "Shell",
        image: { src: "/media/flock.webp", alt: "A flock of brown hens scratching in the straw" },
        badge: "Best value",
      },
      {
        id: "weekly",
        category: "eggs",
        name: "Weekly tray",
        description: "A full tray of 30 eggs at your gate every Saturday. Skip or stop any week.",
        price: 520,
        unit: "per week",
        optionLabel: "Shell",
        image: { src: "/media/delivery-door.webp", alt: "A courier leaving a cardboard box at a front door" },
      },
      {
        id: "water-500ml",
        category: "water",
        name: "Kabudho Springs 500 ml (Case of 12)",
        description: "Twelve contoured 500 ml bottles of crisp highland spring water. Ideal for school runs, commutes, and active days.",
        price: 480,
        unit: "case of 12",
        optionLabel: "Cap style",
        options: [
          { id: "classic", label: "Classic cap" },
          { id: "sports", label: "Sports cap" },
        ],
        image: { src: "/water/kabudho-500ml-classic.webp", alt: "Kabudho Springs 500 ml natural spring water bottle" },
        badge: "Everyday pack",
      },
      {
        id: "water-5l",
        category: "water",
        name: "Kabudho Springs 5 L Bottle",
        description: "Sturdy 5-litre family bottle with spiral-ribbed shoulders and a moulded cobalt carry handle for easy pouring.",
        price: 180,
        unit: "5 litres",
        optionLabel: "Temperature",
        options: [
          { id: "room-temp", label: "Room temperature" },
          { id: "chilled", label: "Chilled" },
        ],
        image: { src: "/water/kabudho-5l.webp", alt: "Kabudho Springs 5 litre spring water bottle with carry handle" },
      },
      {
        id: "water-18l",
        category: "water",
        name: "Kabudho Springs 18 L Dispenser",
        description: "High-capacity 18-litre dispenser bottle with wave-ribbed strength — built for Nairobi homes, kitchens, and offices.",
        price: 450,
        unit: "18 litres",
        optionLabel: "Delivery option",
        options: [
          { id: "refill", label: "Refill exchange" },
          { id: "dispenser-ready", label: "Dispenser ready" },
        ],
        image: { src: "/water/kabudho-18l.webp", alt: "Kabudho Springs 18 litre dispenser spring water bottle" },
        badge: "Best value",
      },
    ],
  },

  water: {
    id: "water",
    label: "Kabudho Springs · Pure Spring Water",
    brand: "Kabudho Springs",
    tagline: "DRINK THE CALM",
    title: "Kabudho Springs —",
    titleEm: "Drink the Calm.",
    intro: "Crisp, naturally filtered highland spring water bottled at source and delivered straight to your doorstep across Nairobi alongside our farm rounds.",
    story: "From pocket-ready 500 ml cases to 5 L family handle jugs and 18 L office dispensers, every bottle is tamper-sealed for clean, balanced hydration.",
    highlights: [
      { label: "Bottled at source", value: "Tamper-sealed PET" },
      { label: "Nairobi delivery", value: "Wed & Sat, 9–6" },
      { label: "Pay on delivery", value: "M-Pesa or cash" },
    ],
    productIds: ["water-500ml", "water-5l", "water-18l"],
    note: "Delivered on our Wednesday and Saturday Nairobi routes. Free delivery on combined orders of KSh 2,000 or more.",
  },


  about: {
    id: "story",
    label: "Our story",
    title: "Three generations",
    titleEm: "on one gravel road.",
    paragraphs: [
      "Our grandfather grew tea on this land in the Limuru hills until 1998. After that the fields sat for ten years, until my sister and I bought forty kienyeji hens, a secondhand mobile coop and an egg scale, and sold our first trays from a stall at the Limuru market.",
      "Today there are 1,800 hens in three flocks, each with a portable coop that rolls to fresh grass every three days. We’ve turned down every offer to get bigger than we can look after in person.",
    ],
    image: { src: "/media/family-field.webp", alt: "Three people working in a green field with mountains behind" },
    secondImage: { src: "/media/woman-hens.webp", alt: "A woman sitting on a hay bale among her hens" },
    quote: { text: "If we couldn’t walk the whole farm before breakfast, it would be too big.", by: "The Meadowlay family" },
    stats: [
      { value: "1,800", label: "Hens", detail: "Three flocks of 600" },
      { value: "40", label: "Acres", detail: "Twelve paddocks of grass and clover" },
      { value: "3", label: "Days per paddock", detail: "Then the coop rolls on" },
      { value: "90", label: "m² per hen", detail: "Many times the minimum" },
    ],
  },

  process: {
    id: "delivery",
    label: "Delivery",
    title: "Laid Tuesday.",
    titleEm: "At your door Wednesday.",
    lede: "From the nest box to your door in under 48 hours, in an insulated box with a gel pack. We pack on delivery morning, so nothing sits in a warehouse over the weekend.",
    image: { src: "/media/delivery-door.webp", alt: "A courier leaving a cardboard box at a front door" },
    steps: [
      { title: "Collected", text: "Two rounds a day. Anything cracked or odd-looking stays with us." },
      { title: "Packed", text: "Candled by hand and dated at 6 a.m. on delivery day, Wednesday or Saturday." },
      { title: "Delivered", text: "At your door between 9 a.m. and 6 p.m. EAT. Leave the empty trays out and we’ll take them back." },
    ],
  },

  gallery: {
    label: "Around the farm",
    title: "A look",
    titleEm: "around.",
    images: [
      { src: "/media/pasture-hen.webp", alt: "A brown hen standing in green pasture", caption: "The east paddock" },
      { src: "/media/hen-close.webp", alt: "Close-up of a brown hen walking across grass", caption: "Out on the grass" },
      { src: "/media/barn-sunrise.webp", alt: "Old barns in a meadow at sunrise with mountains behind", caption: "6:10 a.m., first light" },
      { src: "/media/flock.webp", alt: "A flock of brown hens scratching in the straw", caption: "The flock" },
      { src: "/media/woman-hens.webp", alt: "A woman sitting on a hay bale among her hens", caption: "Feeding time" },
    ],
  },

  testimonials: {
    label: "Kind words",
    title: "From the",
    titleEm: "kitchen table.",
    items: [
      { quote: "The yolks are deep orange, and my kids noticed before I did. (Demo review)", name: "Wanjiku M.", detail: "Kilimani, weekly tray since 2024" },
      { quote: "Saturday delivery is like clockwork, and they really do take the trays back. (Demo review)", name: "Brian O.", detail: "Westlands" },
      { quote: "We bake a lot. A tray a week and we still run out by Thursday. (Demo review)", name: "The Otieno family", detail: "Karen" },
    ],
  },

  faq: {
    label: "Questions",
    title: "Good",
    titleEm: "questions.",
    items: [
      { q: "Where do you deliver?", a: "Across Nairobi, including Westlands, Kilimani, Kileleshwa, Lavington, Karen, Runda, Ruaka, Gigiri, Parklands and Ngong Road, plus Kiambu town, Ruiru and Limuru. We deliver on Wednesdays and Saturdays between 9 a.m. and 6 p.m. EAT." },
      { q: "Is there a delivery fee?", a: "Delivery is KSh 150 within Nairobi and KSh 250 to Kiambu, Ruiru and Limuru. It is free on orders of KSh 2,000 or more. We confirm the fee on WhatsApp." },
      { q: "Brown or white, is there a difference?", a: "Only the shell colour, which comes from the breed. Same hens’ diet, same price." },
      { q: "How fresh are the eggs?", a: "They are collected the day before delivery and packed that morning, so under 48 hours from nest box to doorstep." },
      { q: "How do I pay?", a: "Pay on delivery by M-Pesa or cash, once you have checked your eggs." },
      { q: "Can I return the trays?", a: "Yes. Leave the empty trays out on delivery day and we’ll take them back." },
    ],
  },

  order: {
    label: "Order",
    title: "Order eggs",
    titleEm: "& water.",
    intro: "Tell us what you’d like and where to bring it, right here on the site. You’ll get an Order ID to track your order under My Orders. We’ll confirm your order and the delivery fee before delivery day. Prefer WhatsApp? You can order there instead.",
    areas: ["Westlands", "Kilimani", "Kileleshwa", "Lavington", "Karen", "Runda", "Ruaka", "Gigiri", "Parklands", "Ngong Road", "Kiambu town", "Ruiru", "Limuru", "Somewhere else"],
    deliveryDays: ["Wednesday", "Saturday", "Either day is fine"],
    success: "Order received, we’ll confirm your delivery shortly.",
  },

  seo: {
    title: "Meadowlay Farm: Pasture-raised eggs from Limuru, delivered in Nairobi",
    description: "Pasture-raised eggs from 1,800 hens on 40 acres in Limuru, Kiambu. Half trays and full trays delivered across Nairobi. Laid Tuesday, at your door Wednesday.",
    keywords: ["pasture-raised eggs", "kienyeji eggs", "farm eggs", "egg delivery Nairobi", "tray of eggs", "Limuru", "Kiambu", "Nairobi"],
    ogImage: "/og.jpg",
    ogImageAlt: "Meadowlay Farm: pasture-raised eggs from Limuru, Kiambu. Full tray of 30 eggs for KSh 550.",
    businessType: "Farm",
  },

  footer: {
    note: "Meadowlay Farm is a fictional brand and this site is a template demo; the numbers, people and reviews in it are illustrative.",
    credits:
      "Photography and video from Pexels (Rahime Gül, Alexas Fotos, Erwin Bosman, Robert Schrader, Mizuno K, celal keser, RDNE Stock project, James Cheney). 3D hen: “Hen” by vinish.dev, CC BY 4.0 (resized, compressed and re-posed). Lighting HDRI from Poly Haven (CC0). Type: Fraunces, Inter, DM Mono (SIL OFL).",
  },
};

/* helpers */
export const waLink = (text = site.contact.whatsappMessage) =>
  "https://wa.me/" + site.contact.whatsapp + (text ? "?text=" + encodeURIComponent(text) : "");
export const telLink = () => "tel:" + site.contact.phone.replace(/[^\d+]/g, "");
export const formatPrice = (n: number) =>
  site.currency.code === "KES"
    ? // Kenyan shillings as "KSh 1,350" (Intl prints "Ksh" and adds decimals)
      "KSh " + new Intl.NumberFormat(site.currency.locale, { maximumFractionDigits: n % 1 ? 2 : 0 }).format(n)
    : new Intl.NumberFormat(site.currency.locale, { style: "currency", currency: site.currency.code }).format(n);
export const productById = (id: string) => site.products.items.find((p) => p.id === id);
export const productOptions = (p?: Product): ProductOption[] =>
  p?.options ?? site.carton.shells.map((s) => ({ id: s.id, label: s.label }));
export const productOptionLabel = (p?: Product): string =>
  p?.optionLabel ?? (p?.category === "water" ? "Option" : "Shell");
export const optionLabel = (productId?: string | null, optionId?: string | null): string | undefined => {
  if (!optionId) return undefined;
  if (productId) {
    const p = productById(productId);
    const hit = productOptions(p).find((o) => o.id === optionId)?.label;
    if (hit) return hit;
  }
  for (const p of site.products.items) {
    const hit = productOptions(p).find((o) => o.id === optionId)?.label;
    if (hit) return hit;
  }
  return site.carton.shells.find((s) => s.id === optionId)?.label;
};

/** Same as site.url, without a trailing slash. */
export const siteUrl = site.url.replace(/\/+$/, "");
