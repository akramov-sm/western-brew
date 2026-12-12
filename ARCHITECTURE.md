# Архитектура

## Схема
Браузер / Telegram Mini App → Next.js (Vercel) → Supabase (Postgres + RLS, Auth, Storage, Realtime) → outbox → Telegram Bot API.

## Структура будущего кода
```
src/
  app/(site)/        публичные страницы
  app/admin/  app/kds/
  app/api/telegram/  вебхук и авторизация
  features/{booking,menu,orders,loyalty,feedback,analytics}/
  components/ui/     общие компоненты
  lib/{supabase,telegram,i18n,validation}/
supabase/migrations/
tests/{unit,e2e}/
```

## Решения и причины
- Критичные операции (бронь, заказ, слот, промокод, баллы) — функции Postgres: атомарность и защита от гонок.
- Чтение — Server Components; изменения — Server Actions с проверкой сессии и схемы.
- RLS — основная граница доступа; `service_role` только на сервере.
- Уведомления через outbox: сбой Telegram не ломает операцию.
- Telegram-вход: сервер проверяет `initData`, затем выдаёт сессию Supabase.

## Зависимости (ставятся на этапе 1, сейчас не установлены)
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
