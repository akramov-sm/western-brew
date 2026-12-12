# Архитектура

## Схема
Браузер / Telegram Mini App → Next.js (Vercel) → Supabase (Postgres + RLS, Auth, Storage, Realtime) → outbox → Telegram Bot API.

## Структура кода
```
src/
  app/[locale]/        сайт (ru, uz, en); позже admin и Mini App
  components/layout/   шапка, footer, переключатель языка
  components/ui/       общие компоненты
  components/motion/   анимации
  features/            booking, menu, orders, pre-order, ai, ... (по мере фаз)
  i18n/                локали и словари
  proxy.ts             перенаправление на локаль
data/menu/             источник меню
scripts/               проверки данных
supabase/migrations/   PHASE 3
```
Словари свои, без i18n-библиотеки: трёх локалей и статических текстов для этого достаточно.

## Решения и причины
- Критичные операции (бронь, заказ, слот, промокод, баллы) — функции Postgres: атомарность и защита от гонок.
- Чтение — Server Components; изменения — Server Actions с проверкой сессии и схемы.
- RLS — основная граница доступа; `service_role` только на сервере.
- Уведомления через outbox: сбой Telegram не ломает операцию.
- Telegram-вход: сервер проверяет `initData`, затем выдаёт сессию Supabase.

## Зависимости (фактически установленные — в `package.json`; остальные ставятся в своих фазах)
| Пакет | Версия | Примечание |
|---|---|---|
| next, eslint-config-next | 16.5.1 | Node ≥ 20.9 |
| react, react-dom | 19.3.1 | |
| typescript | ~6.0 | 7.x несовместим с `typescript-eslint` 8.75 |
| tailwindcss | 4.3.5 | |
| eslint | ^9 | выбран консервативно; 10 проверить с плагинами Next |
| gsap, @gsap/react | 3.15.1, 2.1.2 | |
| lenis | 1.3.30 | по необходимости |
| @supabase/supabase-js, @supabase/ssr | 2.120.0, 0.12.7 | supabase-js требует Node ≥ 22 |
| recharts | 3.11.3 | только админка |
| @tma.js/sdk-react | 3.0.23 | Mini App |
| @playwright/test | 1.66.0 | |

Версии сверены с реестром npm 2026-12-12. Совместимость проверена по `peerDependencies` и `engines`, без установки. Framer Motion, Redux и UI-киты не нужны.

## Источник меню

С настроенным Supabase меню читается из базы (`src/features/menu/menu-database.ts`), страницы обновляются не чаще раза в 60 секунд. Без ключей сборка берёт `data/menu`. Фото пока берутся из `public/images/menu`; загрузка через Storage появится с админкой. SQL копируйте с `LC_CTYPE=UTF-8 pbcopy`.

## Вход и заказы

Вход, корзина и список заказов работают в браузере через `@supabase/supabase-js`; права проверяют RLS и серверные функции. Корзина лежит в localStorage, цены и сумму считает `create_order`. Оформление находится на `/cart`, история — на `/account` (отдельных `/checkout` и `/order/[code]` пока нет). Серверную сессию (`@supabase/ssr`) решить при создании админки.

## Помощник и Telegram

`POST /api/assistant` вызывает Gemini (`AI_PROVIDER=google`, `AI_MODEL`); инструменты только читают меню. Ограничение 10 запросов в минуту на IP хранится в памяти сервера. `POST /api/telegram/auth` проверяет подпись initData и выдаёт одноразовый токен входа Supabase; скрипт Telegram загружается только внутри Telegram.
