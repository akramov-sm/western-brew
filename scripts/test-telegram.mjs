import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { verifyInitData } from "../src/features/telegram/verify.ts";

const token = "1:test-token";
const now = Date.now();
const sign = (fields) => {
  const check = Object.entries(fields).map(([k, v]) => `${k}=${v}`).sort().join("\n");
  const secret = createHmac("sha256", "WebAppData").update(token).digest();
  return new URLSearchParams({ ...fields, hash: createHmac("sha256", secret).update(check).digest("hex") }).toString();
};
const fields = { auth_date: String(Math.floor(now / 1000)), user: JSON.stringify({ id: 42, first_name: "Test" }) };
const good = sign(fields);

assert.equal(verifyInitData(good, token, now)?.id, 42);
assert.equal(verifyInitData(good, "1:other", now), null, "чужой токен");
assert.equal(verifyInitData(good.replace("42", "43"), token, now), null, "подмена пользователя");
assert.equal(verifyInitData(good, token, now + 2 * 3_600_000), null, "устаревшие данные");
assert.equal(verifyInitData("user=%7B%7D", token, now), null, "нет подписи");
console.log("ok - подпись Telegram: 5 проверок");
