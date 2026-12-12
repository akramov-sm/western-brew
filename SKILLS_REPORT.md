# Отчёт по Skills (2026-12-12)

## Созданы самостоятельно и установлены
Путь: `.claude/skills/<название>/SKILL.md`.

| Skill | Назначение |
|---|---|
| `restaurant-booking` | бронирование и карта зала |
| `restaurant-menu` | меню и админка меню |
| `restaurant-operations` | заказы, KDS, лояльность, аналитика |
| `telegram-mini-app` | Telegram Mini Apps (замена стороннему) |

## Сторонние: проверены, НЕ установлены
Целевой путь: `.claude/skills/<название>/`. Подготовленные копии лежат во временной папке `/private/tmp/claude-501/s/138250517072/scratchpad/stage/` (может очищаться при перезагрузке).

| Skill | Источник (репозиторий @ коммит) | Лицензия | Назначение |
|---|---|---|---|
| frontend-design | anthropics/skills @ c82f95b | Apache-2.0 | Frontend Design |
| ui-ux-pro-max | nextlevelbuilder/ui-ux-pro-max-skill @ 24355cf | MIT | UI/UX |
| tailwind-design-system | wshobson/agents @ 5f9deaa | MIT | Design Systems |
| typescript-advanced-types | wshobson/agents @ 5f9deaa | MIT | TypeScript |
| better-typography | jakubkrehel/skills @ db4bc36 | MIT | Typography |
| vercel-react-best-practices | vercel-labs/agent-skills @ 18e8440 | MIT | React, Next.js |
| vercel-react-view-transitions | vercel-labs/agent-skills @ 18e8440 | MIT | Page Transitions |
| next-performance | vercel/next.js @ 2b11162 | MIT | Next.js, производительность |
| next-bundle-optimizer | vercel/next.js @ 2b11162 | MIT | размер бандла |
| gsap-core, -timeline, -scrolltrigger, -react, -plugins, -performance | greensock/gsap-skills @ aed9cfd | MIT | GSAP, ScrollTrigger |
| lenis | darkroomengineering/lenis @ 5d74a65 | MIT | Lenis |
| supabase | supabase/agent-skills @ c9be0e9 | MIT | Supabase |
| supabase-postgres-best-practices | supabase/agent-skills @ c9be0e9 | MIT | PostgreSQL |
| playwright-cli | microsoft/playwright-cli @ 9d4d8e9 | Apache-2.0 | Playwright |
| accessibility | addyosmani/web-quality-skills @ afa8da9 | MIT | Accessibility |
| core-web-vitals | addyosmani/web-quality-skills @ afa8da9 | MIT | Web Performance |
| parallax-image | lscottart/animation-library @ 7e50d12 | MIT | Parallax |

### Результат проверки копий
- Символических ссылок, скрытых Unicode-символов, шаблонов вида `curl | sh` и `rm -rf` не найдено.
- Скрипты есть только в `ui-ux-pro-max` (Python, стандартная библиотека; сетевых вызовов в рабочих скриптах не найдено). Папка тестов из копии удалена. Скрипты не запускались.
- Из копии `playwright-cli` убрано `allowed-tools`, из `parallax-image` — `model` и `effort`; в `parallax-image` добавлено `name`.
- `playwright-cli` требует Node.js и сам пакет; `supabase` может предлагать отправить отзыв в GitHub (только с разрешения).
- Проверка выборочная (поиск по шаблонам и чтение описаний), это не полный аудит каждого файла.

## Не выбраны
| Что | Причина |
|---|---|
| ultra-frontend-skill | дублирует frontend-design, GSAP и UI/UX; тянет Framer Motion и Three.js |
| остальные 11 из animation-library | декоративные эффекты, пока не нужны |
| rithprohos/telegram-mini-app-skills | не найден файл лицензии |
| sickn33 telegram-mini-app | уклон в TON и криптоплатежи |
| ssheleg/telegram-dev | репозиторий не клонируется |
| vercel-labs/next-skills | переехал в vercel/next.js |
| webapp-testing | дублирует playwright-cli |
| web-design-guidelines, composition-patterns, web-quality performance | пересекаются с выбранными |

## Проверки среды
| Проверка | Результат |
|---|---|
| Структура и документы | созданы |
| Дубли среди установленных | нет |
| Секреты | в `.env.example` только пустые значения и localhost |
| Зависимости | не устанавливались; версии сверены с npm (см. `ARCHITECTURE.md`) |
| SQL-схема | на сервере не выполнялась |
| lint, typecheck, build | неприменимо: кода нет, Node.js не установлен |

## Вручную
1. Установить Node.js 24 LTS и GitHub CLI.
2. Подтвердить допущения в `PROJECT_SPEC.md` и палитру.
3. Открывать Claude Code в папке `AI-Workspace`, чтобы Skills и `CLAUDE.md` подхватывались.
4. Создать проекты Supabase, Vercel и Telegram-бота (на этапах из `TASKS.md`).
