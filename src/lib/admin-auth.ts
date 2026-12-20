/** Admin access: open demo mode unless ADMIN_PASSWORD is set; then an httpOnly cookie holding a hash of the password. */
import { createHash, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

export const ADMIN_COOKIE = "farm_admin";

export const adminLocked = () => !!process.env.ADMIN_PASSWORD;

const token = () => createHash("sha256").update("farm-admin:" + (process.env.ADMIN_PASSWORD ?? "")).digest("hex");

export function passwordMatches(input: string): boolean {
  const pw = process.env.ADMIN_PASSWORD;
  if (!pw) return true;
  const a = createHash("sha256").update(input).digest();
  const b = createHash("sha256").update(pw).digest();
  return timingSafeEqual(a, b);
}

export async function isAdminAuthed(): Promise<boolean> {
  if (!adminLocked()) return true;
  const c = (await cookies()).get(ADMIN_COOKIE)?.value ?? "";
  const t = token();
  return c.length === t.length && timingSafeEqual(Buffer.from(c), Buffer.from(t));
}

export const sessionToken = token;
