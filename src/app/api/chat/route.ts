import { site } from "@/config/site";
import { answerFromSite, askOpenAI } from "@/lib/chat";

/**
 * POST /api/chat  { message: string, history?: [{ role, content }] }
 * Returns { reply, actions, topics, source }.
 * Free demo mode (default): keyword responder grounded in src/config/site.ts.
 * If OPENAI_API_KEY is set in the environment, OpenAI answers instead (falls back to the free responder on error).
 */
export async function POST(req: Request) {
  if (!site.features.chatbot) return Response.json({ error: "Chat is disabled" }, { status: 404 });
  let body: { message?: unknown; history?: unknown };
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const message = typeof body.message === "string" ? body.message.trim() : "";
  if (!message) return Response.json({ error: "Message is required" }, { status: 400 });
  if (message.length > 500) return Response.json({ error: "Message is too long (500 characters max)" }, { status: 413 });
  const history = Array.isArray(body.history)
    ? (body.history as { role?: unknown; content?: unknown }[])
        .filter((m) => (m.role === "user" || m.role === "assistant") && typeof m.content === "string")
        .map((m) => ({ role: m.role as "user" | "assistant", content: String(m.content).slice(0, 500) }))
    : [];
  const ai = await askOpenAI(message, history);
  return Response.json(ai ?? answerFromSite(message), { headers: { "Cache-Control": "no-store" } });
}
