# Задачи

После каждого этапа: lint, typecheck, build, коммит. e2e и сложные тесты — в конце.
Следующая фаза начинается только после подтверждения владельца.

## Среда
- [x] Документация, Skills
- [x] Node.js 24 LTS (`~/.local`)
- [ ] GitHub CLI (для отправки в GitHub)
- [x] Перенос меню и сверка

## PHASE 1 — Foundation
- [x] Next.js, TypeScript, Tailwind, ESLint, архитектура
- [x] Токены, Manrope, языки, UI-компоненты
- [x] Sticky navigation, базовые анимации, каркас главной

## PHASE 2 — Website
- [x] Главная, 12 категорий, 194 позиции, Product Details, поиск, фильтр по цене, сортировка, «О ресторане», «Контакты»
- [ ] Фото блюд и интерьера (`public/images/menu/`)
- [ ] Переводы названий и описания блюд (нужно решение владельца)
- [ ] Карта, адрес, телефон, часы работы

## PHASE 3 — Backend
- [x] Миграции, RLS, Storage, seed, серверные функции, предзаказы (проверены локально: `npm run db:test`)
- [x] Проект Supabase `western-brew`: SQL применён, меню и права гостя проверены через REST
- [x] Меню сайта читается из Supabase
- [ ] Auth и клиентские действия (нужно решение о способе входа)

## PHASE 4 — Orders & Delivery
- [ ] Корзина, оформление, слоты, доставка, статусы, история

## PHASE 5 — Reservations & Pre-Orders
- [ ] Floor plan, столы, доступность, защита от двойной брони, Signature Pre-Order

## PHASE 6 — Admin
- [ ] Все разделы из `PROJECT_SPEC.md`, аналитика, отзывы, промокоды, лояльность

## PHASE 7 — AI & Telegram
- [ ] `AI_ASSISTANT.md`, Mini App

## PHASE 8 — QA & Deploy
- [ ] Playwright, accessibility, безопасность, производительность, Vercel
