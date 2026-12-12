import { createHmac, timingSafeEqual } from "node:crypto";

export type TelegramUser = { id: number; first_name?: string; language_code?: string };

const MAX_AGE_SECONDS = 3600;

/** Проверка подписи initData по правилам Telegram Mini Apps. Возвращает null, если доверять нельзя. */
export function verifyInitData(initData: string, botToken: string, now = Date.now()): TelegramUser | null {
  const params = new URLSearchParams(initData);
  const hash = params.get("hash");
  if (!hash || !/^[0-9a-f]{64}$/.test(hash)) return null;
  params.delete("hash");

  const check = [...params].map(([key, value]) => `${key}=${value}`).sort().join("\n");
  const secret = createHmac("sha256", "WebAppData").update(botToken).digest();
  const expected = createHmac("sha256", secret).update(check).digest();
  if (!timingSafeEqual(expected, Buffer.from(hash, "hex"))) return null;

  const age = now / 1000 - Number(params.get("auth_date"));
  if (!(age >= -60 && age <= MAX_AGE_SECONDS)) return null;

  try {
    const user = JSON.parse(params.get("user") ?? "") as TelegramUser;
    return Number.isSafeInteger(user.id) ? user : null;
  } catch {
    return null;
  }
}
