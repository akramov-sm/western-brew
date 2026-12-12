import { askAssistant, type Turn } from "@/features/assistant/gemini";
import { isLocale } from "@/i18n/config";

// Простое ограничение на экземпляр сервера; перед запуском нужно общее хранилище.
const hits = new Map<string, number[]>();

function tooMany(ip: string) {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((time) => now - time < 60_000);
  recent.push(now);
  if (hits.size > 5000) hits.clear();
  hits.set(ip, recent);
  return recent.length > 10;
}

const isTurn = (value: unknown): value is Turn => {
  const turn = value as Turn | null;
  return (turn?.role === "user" || turn?.role === "assistant") && typeof turn.text === "string" && turn.text.length <= 2000;
};

export async function POST(request: Request) {
  const { AI_PROVIDER, AI_API_KEY, AI_MODEL } = process.env;
  if (AI_PROVIDER !== "google" || !AI_API_KEY || !AI_MODEL) return Response.json({ error: "unavailable" }, { status: 503 });
  if (tooMany(request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local")) {
    return Response.json({ error: "limit" }, { status: 429 });
  }

  const body = (await request.json().catch(() => null)) as { locale?: string; turns?: unknown[] } | null;
  const turns = Array.isArray(body?.turns) ? body.turns.slice(-11) : [];
  const last = turns.at(-1);
  if (!body?.locale || !isLocale(body.locale) || !turns.every(isTurn) || !isTurn(last) || last.role !== "user" || last.text.length > 500) {
    return Response.json({ error: "bad_request" }, { status: 400 });
  }

  try {
    return Response.json(await askAssistant(body.locale, turns as Turn[], AI_API_KEY, AI_MODEL));
  } catch (error) {
    // В журнал попадает только код ошибки, без ключа и текста переписки.
    const code = error instanceof Error ? error.message : "unknown";
    console.error("assistant:", code);
    return code === "gemini_429"
      ? Response.json({ error: "limit" }, { status: 429 })
      : Response.json({ error: "failed" }, { status: 502 });
  }
}
