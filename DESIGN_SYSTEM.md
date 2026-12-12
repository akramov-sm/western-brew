# Дизайн-система WESTERN BREW

Одна для сайта, админки и Mini App. Палитра из Master Prompt (2026-12-12). Логотипа пока нет: используется текстовый знак.
Токены в коде: `src/app/globals.css`.

## Цвета
| Токен | HEX | Назначение |
|---|---|---|
| `espresso` | `#211A16` | тёмные поверхности, основной текст |
| `walnut` | `#493326` | вторичные тёмные поверхности, кнопки на светлом |
| `brass` | `#B18A5A` | линии, акценты; кнопки с текстом `espresso` |
| `cream` | `#E9DFCE` | секции, текст на тёмном |
| `ivory` | `#F7F4ED` | основной фон |
| `muted` | `#6A5A4E` | вторичный текст на светлом (производный) |
| `success` / `danger` | `#3F6342` / `#A23324` | статусы |

`brass` не использовать как цвет текста на светлом фоне (контраст недостаточен).

## Типографика — Manrope
display `clamp(2.75rem, 8vw, 6rem)`/1.02, 800 · h1 `clamp(2rem,4vw,3rem)`/1.1 · h2 `clamp(1.75rem,3vw,2.5rem)`/1.15, 700 · h3 1.25rem, 700 · body 1rem/1.6 · small 0.875rem.
Цены — `tabular-nums`. Без набора меток заглавными.

## Размеры
Шаг 4 px. Радиусы: 4 (поля и кнопки), 8 (карточки). Контейнер 1200 px. Касание ≥ 44 px.

## Слои
base 0 · sticky-категории 30 · шапка 40 · выпадающие 50 · drawer 60 · модальные 70 · toast 80.

## Движение
Микро 150 мс, переход 250 мс, reveal 700 мс; `power2.out`. Один выразительный момент на экране, а не анимация каждого блока.

## Компоненты
Есть: ButtonLink, Container, Section, Header, Footer, LocaleSwitcher, Reveal.
Позже: Button, Input, Select, Card, Chip, Modal, Drawer, Toast, Skeleton, EmptyState, StatusBadge, CategoryNav.
