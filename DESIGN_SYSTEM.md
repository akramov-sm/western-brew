# Дизайн-система WESTERN BREW

Статус палитры: утверждена владельцем 2026-12-12. Логотипа пока нет.

## Цвета
| Токен | HEX | Назначение |
|---|---|---|
| `--wb-ink` | `#1C1410` | основной текст, тёмный фон |
| `--wb-cream` | `#FBF7F0` | основной фон |
| `--wb-parchment` | `#F1E8DA` | карточки, секции |
| `--wb-leather` | `#8A4B24` | основные кнопки, ссылки |
| `--wb-brass` | `#D29A4A` | акценты; текстом только на `ink` |
| `--wb-muted` | `#6B5A4E` | вторичный текст |
| `--wb-success` | `#3F6342` | успех |
| `--wb-danger` | `#A23324` | ошибка |

Проверенный контраст: ink/cream 17,0; muted/cream 6,15; cream/leather 6,32; ink/brass 7,31.
`brass` не использовать как цвет текста на светлом фоне.

## Типографика — Manrope
| Роль | Размер / интерлиньяж | Вес |
|---|---|---|
| display | `clamp(2.5rem, 6vw, 4.5rem)` / 1.05 | 800 |
| h1 | `clamp(2rem, 4vw, 3rem)` / 1.1 | 800 |
| h2 | 1.75rem / 1.2 | 700 |
| h3 | 1.25rem / 1.3 | 700 |
| body | 1rem / 1.6 | 400 |
| small | 0.875rem / 1.5 | 500 |

Цены и таймеры — `font-variant-numeric: tabular-nums`. Проверить отображение узбекских `oʻ`, `gʻ` в Manrope.

## Размеры
- Отступы (шаг 4 px): 4, 8, 12, 16, 24, 32, 48, 64, 96.
- Радиусы: 8 (поля), 12 (карточки), 999 (чипы).
- Контейнер 1200 px; брейкпоинты Tailwind.
- Цель касания ≥ 44×44 px.

## Слои (z-index)
base 0 · sticky-категории 30 · шапка 40 · выпадающие 50 · drawer 60 · модальные 70 · toast 80.

## Движение
Микро 150 мс, переход 250 мс, reveal 600 мс; `power2.out`.

## Tailwind 4
```css
@theme {
  --color-ink: #1c1410;
  --color-cream: #fbf7f0;
  --color-parchment: #f1e8da;
  --color-leather: #8a4b24;
  --color-brass: #d29a4a;
  --color-muted: #6b5a4e;
  --color-success: #3f6342;
  --color-danger: #a23324;
  --font-sans: var(--font-manrope), system-ui, sans-serif;
}
```

## Базовые компоненты
Button, Input, Select, Card, Chip, Modal, Drawer, Toast, Skeleton, EmptyState, StatusBadge, Header, CategoryNav.
