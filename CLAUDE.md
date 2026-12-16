# WESTERN BREW

Ресторан: бронирование, меню, заказы и доставка, админка, Telegram Mini App.
Перед работой прочитай: `PROJECT_SPEC.md`, `ARCHITECTURE.md`, `DATABASE_SCHEMA.md`, `DESIGN_SYSTEM.md`, `TASKS.md`, `SIGNATURE_PRE_ORDER.md`, `AI_ASSISTANT.md`.
Меню и цены: `data/menu/menu-source.psv` (цены без решения владельца не менять).

## Стек
Next.js 16 (App Router), React 19, TypeScript `~6.0` (не 7: линтер не поддерживает), Tailwind CSS 4, GSAP 3, Supabase/PostgreSQL, Telegram Mini Apps, Recharts 3, Vercel, Playwright. Node.js 24 LTS.

## Дизайн
- Интерфейс и навигация используют Manrope (`next/font`, подмножества `latin`, `latin-ext`, `cyrillic`). Первый экран и контакты используют Georgia для акцентной типографики, как указано в `DESIGN_SYSTEM.md`.
- Цвета, отступы, радиусы, размеры — только из токенов `DESIGN_SYSTEM.md`.
- Стиль: Premium Western, Modern Steakhouse, editorial, без ковбойских клише. Ясная визуальная иерархия, mobile-first.
- Компоненты переиспользуются; перед созданием нового проверь существующие.
- Этот файл и `DESIGN_SYSTEM.md` важнее советов сторонних Skills (выбор шрифтов, палитр, стилей).

## Анимации
- GSAP + ScrollTrigger (`useGSAP`, очистка обязательна). Lenis — только там, где он нужен; не в админке и KDS.
- Допустимы: parallax, scroll reveal, hover, переходы страниц, микровзаимодействия.
- Не перегружать. Только `transform`/`opacity`. `prefers-reduced-motion` соблюдать всегда.
- Переходы страниц — View Transitions; не совмещать с GSAP на одном элементе. Framer Motion не добавлять.

## Навигация
- Sticky-шапка: прячется при прокрутке вниз, появляется вверх, после порога меняет фон.
- Категории меню закреплены под шапкой.
- z-index только из шкалы токенов; `scroll-margin-top` = высота закреплённых панелей.
- Ничего не перекрывать, включая safe area Telegram.

## Качество
- Не имитировать backend через localStorage и клиентские заглушки.
- AI не выдумывает блюда, цены, наличие; записи подтверждает пользователь.
- Следующая PHASE из `TASKS.md` — только после подтверждения владельца.
- Никаких фиктивных кнопок и статичных данных вместо бизнес-логики.
- Не дублировать компоненты и логику.
- Все формы валидируются на клиенте и сервере, имеют состояния загрузки, ошибки и успеха.
- TypeScript `strict`, без `any` и `@ts-ignore` без объяснения.
- RLS на всех таблицах; секреты только на сервере; клиентским суммам и ролям не доверять.
- После каждого этапа: lint, typecheck, build. e2e и сложные тесты — последним шагом.
- Перед кодом Next.js сверяйся с `node_modules/next/dist/docs/`.

## Git
Коммит после каждого шага из `TASKS.md`. Правила отправки в GitHub — в глобальном `CLAUDE.md`. `next dev` может дописывать этот файл или `AGENTS.md`: не теряй разделы выше.

## Skills
Бизнес-логика: `restaurant-booking`, `restaurant-menu`, `restaurant-operations`, `telegram-mini-app`. Список и статус остальных — `SKILLS_REPORT.md`.
