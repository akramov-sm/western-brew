import { createClient } from "@supabase/supabase-js";
import { verifyInitData } from "@/features/telegram/verify";

// Вход из Mini App: подпись проверяется на сервере, затем выдаётся одноразовый токен входа.
export async function POST(request: Request) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const secret = process.env.SUPABASE_SECRET_KEY;
  const bot = process.env.TELEGRAM_BOT_TOKEN;
  if (!url || !secret?.startsWith("sb_secret_") || !bot) return Response.json({ error: "unavailable" }, { status: 503 });

  const body = (await request.json().catch(() => null)) as { initData?: unknown } | null;
  const user = typeof body?.initData === "string" ? verifyInitData(body.initData, bot) : null;
  if (!user) return Response.json({ error: "forbidden" }, { status: 401 });

  const admin = createClient(url, secret, { auth: { persistSession: false, autoRefreshToken: false } });
  // Технический адрес: писем на него не отправляется.
  const email = `tg${user.id}@telegram.invalid`;
  const created = await admin.auth.admin.createUser({ email, email_confirm: true });
  if (created.error && created.error.code !== "email_exists") return Response.json({ error: "failed" }, { status: 502 });

  const link = await admin.auth.admin.generateLink({ type: "magiclink", email });
  if (link.error) return Response.json({ error: "failed" }, { status: 502 });

  if (created.data.user) {
    await admin.from("profiles").update({ telegram_id: user.id, name: user.first_name ?? null }).eq("user_id", created.data.user.id);
  }
  return Response.json({ tokenHash: link.data.properties.hashed_token });
}
