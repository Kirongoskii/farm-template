/* Order enquiry: the shape and the validation, shared by the form (client) and the route handler (server). */
import { site } from "@/config/site";

export type Enquiry = {
  name: string;
  phone: string;
  email: string;
  productId: string;
  option: string;
  quantity: number;
  area: string;
  address: string;
  message: string;
  /** preferred delivery day, one of site.order.deliveryDays */
  deliveryDay?: string;
  contactVia: "whatsapp" | "phone" | "email";
  /** honeypot: real people leave it empty */
  company?: string;
};
export type EnquiryErrors = Partial<Record<keyof Enquiry, string>>;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function validateEnquiry(e: Partial<Enquiry>): EnquiryErrors {
  const err: EnquiryErrors = {};
  const name = (e.name ?? "").trim();
  if (name.length < 2) err.name = "Please tell us your name.";
  else if (name.length > 80) err.name = "That name is a bit long (80 characters max).";
  const digits = (e.phone ?? "").replace(/[^\d]/g, "");
  if (digits.length < 7 || digits.length > 15) err.phone = "Enter a phone number we can call or WhatsApp, e.g. +254 712 345 678.";
  const email = (e.email ?? "").trim();
  if (email && !EMAIL.test(email)) err.email = "That email address doesn’t look right.";
  if (e.contactVia === "email" && !email) err.email = "Add an email address, or pick another way to reach you.";
  if (!site.products.items.some((p) => p.id === e.productId)) err.productId = "Pick a product.";
  const q = Number(e.quantity);
  if (!Number.isInteger(q) || q < 1 || q > 50) err.quantity = "Choose a quantity from 1 to 50.";
  if (!e.area || !site.order.areas.includes(e.area)) err.area = "Pick your area.";
  if (!e.deliveryDay || !site.order.deliveryDays.includes(e.deliveryDay)) err.deliveryDay = "Pick a delivery day.";
  if ((e.address ?? "").length > 200) err.address = "Keep the address under 200 characters.";
  if ((e.message ?? "").length > 1000) err.message = "Keep the note under 1,000 characters.";
  if (!["whatsapp", "phone", "email"].includes(e.contactVia ?? "")) err.contactVia = "How should we reach you?";
  return err;
}
