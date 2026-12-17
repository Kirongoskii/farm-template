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
export type Product = {
  id: string;
  name: string;
  description: string;
  price: number;
  /** shown after the price, e.g. "per dozen" */
  unit?: string;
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
  seo: { title: string; description: string; keywords: string[]; ogImage: string; businessType: string };
  footer: { note: string; credits: string };
};

/* ------------------------------------------------------------------ */
/* Content                                                            */
/* ------------------------------------------------------------------ */
export const site: SiteConfig = {
  name: "Meadowlay Farm",
  shortName: "Meadowlay",
  tagline: "Pasture-raised eggs from Colorado's Front Range",
  url: "https://meadowlay-farm.example.com",
  locale: "en_US",
  currency: { code: "USD", locale: "en-US" },

  theme: {
    colors: {
      cream: "#FFF7EA",
      brown: "#33220F",
      brownSoft: "#5b4630",
      accent: "#F4A917",
      accentHover: "#ffbb31",
    },
  },

  features: { carton3d: true, hen3d: true, smoothScroll: true, whatsappButton: true },

  contact: {
    phone: "+254 113 196 070",
    // Real WhatsApp number for orders (Ian: 0113196070). Replace it with each client's number (digits only, country code first)
    whatsapp: "254113196070",
    whatsappMessage: "Hi Meadowlay Farm, I'd like to order eggs.",
    email: "orders@meadowlayfarm.example",
    address: { locality: "Fort Collins", region: "Colorado", country: "US" },
    hours: "Deliveries Tuesdays and Fridays, 10 a.m. to 6 p.m.",
    openingHours: ["Tu 10:00-18:00", "Fr 10:00-18:00"],
    geo: { lat: 40.65, lng: -105.08 },
  },

  nav: [
    { label: "The eggs", href: "#eggs" },
    { label: "Shop", href: "#products" },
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
    eyebrow: "Pasture-raised eggs · Front Range, Colorado",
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
    text: "We keep 1,800 hens on 40 acres of grass north of Fort Collins. They go out at first light, eat bugs, clover and a little non-GMO corn, and lay wherever they like, mostly in the nest boxes. We collect twice a day, pack every carton ourselves, and drive it to you.",
    link: { label: "How a day on the farm goes", href: "#story" },
  },

  carton: {
    label: "The eggs",
    title: "A dozen,",
    titleEm: "taken apart.",
    orderTitle: "Pick your",
    orderTitleEm: "dozen.",
    steps: [
      { label: "01 / The carton", text: "Twelve large eggs in a moulded-pulp carton. Nothing else goes in the box." },
      { label: "02 / The pulp", text: "The carton is pressed from recycled paper. It goes in the compost or the recycling bin, your pick." },
      { label: "03 / The eggs", text: "Every egg is a little different in size and shade. We think that’s the point." },
    ],
    callouts: [
      { title: "Pasture-raised", detail: "About 970 sq ft of grass per hen", side: "left" },
      { title: "Collected daily", detail: "7 a.m. and 2 p.m., by hand", side: "right" },
      { title: "Graded large", detail: "At least 24 oz to the dozen", side: "right" },
      { title: "Pressed pulp", detail: "Recycled paper, no plastic", side: "right" },
    ],
    productIds: ["dozen", "two-dozen"],
    shells: [
      { id: "brown", label: "Brown", swatch: "#b07a4c" },
      { id: "white", label: "White", swatch: "#f4ece0" },
    ],
    orderNote: "Same price, brown or white. Delivery is included on the Front Range.",
    lid: {
      title: "Meadowlay Farm",
      subtitle: "pasture-raised eggs, Front Range, Colorado",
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
    titleEm: "dozen.",
    intro: "Brown or white, same price. Every order is packed on delivery morning.",
    items: [
      {
        id: "dozen",
        name: "A dozen",
        description: "Twelve large pasture-raised eggs in a moulded-pulp carton.",
        price: 9,
        unit: "per dozen",
        image: { src: "/media/carton-exploded.webp", alt: "A carton of twelve eggs" },
      },
      {
        id: "two-dozen",
        name: "Two dozen",
        description: "Two cartons for bigger kitchens and weekend baking.",
        price: 17,
        unit: "for 24 eggs",
        image: { src: "/media/flock.webp", alt: "A flock of brown hens scratching in the straw" },
        badge: "Best value",
      },
      {
        id: "weekly",
        name: "Weekly dozen",
        description: "A dozen on your porch every Tuesday. Skip or stop any week.",
        price: 8.5,
        unit: "per week",
        image: { src: "/media/delivery-door.webp", alt: "A courier leaving a cardboard box at a front door" },
      },
    ],
  },

  about: {
    id: "story",
    label: "Our story",
    title: "Three generations",
    titleEm: "on one gravel road.",
    paragraphs: [
      "Our grandfather cut hay on this ground until 1998. After that the fields sat for ten years, until my sister and I bought forty hens, a secondhand chicken tractor and an egg scale from a farm auction, and sold our first dozens out of a cooler at the Fort Collins farmers’ market.",
      "Today there are 1,800 hens in three flocks, each with a portable coop that rolls to fresh grass every three days. We’ve turned down every offer to get bigger than we can look after in person.",
    ],
    image: { src: "/media/family-field.webp", alt: "Three people working in a green field with mountains behind" },
    secondImage: { src: "/media/woman-hens.webp", alt: "A woman sitting on a hay bale among her hens" },
    quote: { text: "If we couldn’t walk the whole farm before breakfast, it would be too big.", by: "The Meadowlay family" },
    stats: [
      { value: "1,800", label: "Hens", detail: "Three flocks of 600" },
      { value: "40", label: "Acres", detail: "Twelve paddocks of grass and clover" },
      { value: "3", label: "Days per paddock", detail: "Then the coop rolls on" },
      { value: "970", label: "Sq ft per hen", detail: "Many times the minimum" },
    ],
  },

  process: {
    id: "delivery",
    label: "Delivery",
    title: "Laid Monday.",
    titleEm: "At your door Tuesday.",
    lede: "From the nest box to your porch in under 48 hours, in an insulated box with a gel pack. We pack on delivery morning, so nothing sits in a warehouse over the weekend.",
    image: { src: "/media/delivery-door.webp", alt: "A courier leaving a cardboard box at a front door" },
    steps: [
      { title: "Collected", text: "Two rounds a day. Anything cracked or odd-looking stays with us." },
      { title: "Packed", text: "Candled by hand and dated at 6 a.m. on delivery day, Tuesday or Friday." },
      { title: "Delivered", text: "On your porch between 10 a.m. and 6 p.m. Leave the empty cartons out and we’ll take them back." },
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
      { quote: "The yolks are the colour of the carton label. My kids noticed before I did.", name: "Dana R.", detail: "Loveland, weekly dozen since 2021" },
      { quote: "Tuesday delivery is like clockwork, and they really do take the cartons back.", name: "Marcus T.", detail: "Fort Collins" },
      { quote: "We bake a lot. Two dozen a week and we still run out by Sunday.", name: "The Okafor family", detail: "Boulder" },
    ],
  },

  faq: {
    label: "Questions",
    title: "Good",
    titleEm: "questions.",
    items: [
      { q: "Where do you deliver?", a: "Fort Collins to Colorado Springs, on Tuesdays and Fridays between 10 a.m. and 6 p.m." },
      { q: "Is there a delivery fee?", a: "No. Delivery is included on our Front Range route." },
      { q: "Brown or white, is there a difference?", a: "Only the shell colour, which comes from the breed. Same hens’ diet, same price." },
      { q: "How fresh are the eggs?", a: "They are collected the day before delivery and packed that morning, so under 48 hours from nest box to doorstep." },
      { q: "Can I return the cartons?", a: "Yes. Leave the empty cartons out on delivery day and we’ll take them back." },
    ],
  },

  order: {
    label: "Order",
    title: "Order",
    titleEm: "eggs.",
    intro: "Tell us what you’d like and where to bring it. We’ll confirm by WhatsApp, phone or email before delivery day.",
    areas: ["Fort Collins", "Loveland", "Longmont", "Boulder", "Denver", "Colorado Springs", "Somewhere else"],
    deliveryDays: ["Tuesday", "Friday", "Either day is fine"],
    success: "Almost done: your order is ready in WhatsApp.",
  },

  seo: {
    title: "Meadowlay Farm: Pasture-raised eggs from Colorado's Front Range",
    description: "Pasture-raised eggs from 1,800 hens on 40 acres north of Fort Collins, Colorado. Laid Monday, at your door Tuesday.",
    keywords: ["pasture-raised eggs", "farm eggs", "egg delivery", "Fort Collins", "Colorado"],
    ogImage: "/og.jpg",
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
  new Intl.NumberFormat(site.currency.locale, { style: "currency", currency: site.currency.code }).format(n);
export const productById = (id: string) => site.products.items.find((p) => p.id === id);
