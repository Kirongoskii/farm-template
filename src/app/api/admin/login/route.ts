import { ADMIN_COOKIE, adminLocked, passwordMatches, sessionToken } from "@/lib/admin-auth";

/** POST { password } -> sets the admin cookie. DELETE -> signs out. */
export async function POST(req: Request) {
  if (!adminLocked()) return Response.json({ ok: true, demo: true });
  let password = "";
  try { password = String(((await req.json()) as { password?: unknown }).password ?? ""); } catch {}
  if (!passwordMatches(password)) {
    await new Promise((r) => setTimeout(r, 600)); // slow down guessing
    return Response.json({ ok: false, error: "Wrong password" }, { status: 401 });
  }
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  return Response.json({ ok: true }, {
    headers: { "Set-Cookie": ADMIN_COOKIE + "=" + sessionToken() + "; Path=/; HttpOnly; SameSite=Lax; Max-Age=" + 60 * 60 * 24 * 7 + secure },
  });
}

export async function DELETE() {
  return Response.json({ ok: true }, { headers: { "Set-Cookie": ADMIN_COOKIE + "=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0" } });
}
