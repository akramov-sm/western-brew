---
name: telegram-mini-app
description: Telegram Mini App для WESTERN BREW — подключение, проверка initData на сервере, тема, safe area, кнопки MainButton и BackButton, уведомления бота, вебхук. Использовать при любой работе с Telegram (Mini App, WebApp, bot, initData).
---

# Telegram Mini App

Первоисточники (сверяться перед реализацией): https://core.telegram.org/bots/webapps и https://core.telegram.org/bots/api

## Правила
- `initDataUnsafe` — только для отображения. Личность пользователя подтверждается **сервером** по строке `initData`.
- Токен бота и секрет вебхука — только в серверных переменных, без префикса `NEXT_PUBLIC_`.
- Сайт обязан работать и вне Telegram: проверять наличие окружения, не падать.
- Использовать параметры темы и safe area Telegram поверх токенов `DESIGN_SYSTEM.md`.
- `BackButton` связан с роутером, `MainButton` — с отправкой формы; обработчики снимать при размонтировании.
- Вебхук проверяет заголовок `X-Telegram-Bot-Api-Secret-Token`; повторные `update_id` игнорируются.
- Бот может писать только тому, кто его запустил; ошибки отправки не ломают бронь или заказ.

## Пример: проверка initData
```ts
import { createHmac, timingSafeEqual } from "node:crypto";

export function verifyInitData(initData: string, botToken: string, maxAgeSec = 3600) {
  const params = new URLSearchParams(initData);
  const hash = params.get("hash") ?? "";
  params.delete("hash");
  const check = [...params].map(([k, v]) => `${k}=${v}`).sort().join("\n");
  const secret = createHmac("sha256", "WebAppData").update(botToken).digest();
  const expected = createHmac("sha256", secret).update(check).digest();
  const given = Buffer.from(hash, "hex");
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null;
  const age = Date.now() / 1000 - Number(params.get("auth_date"));
  if (!(age >= 0 && age <= maxAgeSec)) return null;
  return JSON.parse(params.get("user") ?? "null");
}
```

## Критерии качества
- [ ] Изменённая или просроченная `initData` отклоняется (есть тест).
- [ ] Токен не попадает в клиентский бандл и логи.
- [ ] Интерфейс читаем в светлой и тёмной теме Telegram, ничего не перекрыто.
- [ ] Вне Telegram страница открывается без ошибок.
