# Схема БД

Действующий источник — `supabase/migrations/`. Проверено локально на PGlite (`npm run db:test`); применена в проекте Supabase `western-brew` (2026-12-12). Ниже — обзор проекта; промокоды, баллы, модификаторы в заказе и зоны доставки пока не входят в серверные функции (PHASE 4 и 6).

Миграции пишутся в PHASE 3 по Skill `supabase-postgres-best-practices`. Деньги — `bigint` (сумы), время — `timestamptz`.

## Пользователи
| Таблица | Основные поля |
|---|---|
| `users` | `auth.users` Supabase, своей копии нет |
| `profiles` | `user_id` PK→auth.users, `name`, `phone`, `telegram_id` unique, `locale`, `notify_prefs` jsonb |
| `roles` | `user_id` FK, `role` enum(`customer`,`staff`,`admin`), PK(user_id, role) |
| `favorites` | PK(`user_id`, `menu_item_id`) |

## Меню
| Таблица | Основные поля |
|---|---|
| `menu_categories` | `id`, `slug` unique, `name` jsonb, `position`, `is_visible` |
| `menu_items` | `id`, `category_id` FK, `slug` unique, `position`, `portion_value`, `portion_unit`(`g`,`ml`), `is_available`, `labels` text[], `supports_doneness`, `preorder_only`, `prep_minutes`, `archived_at` |
| `menu_item_translations` | PK(`item_id`,`locale`), `name`, `description` |
| `menu_item_ingredients` | `item_id`, `position`, `name` jsonb |
| `menu_item_images` | `item_id`, `path`, `alt` jsonb, `is_primary`, `position` |
| `menu_item_prices` | `item_id`, `price_uzs`, `status`(`preliminary`,`approved`), `valid_from`; действует последняя |
| `menu_item_nutrition` | `item_id` PK, `kcal`, `protein_g`, `fat_g`, `carbs_g`, `is_verified` |
| `menu_item_modifiers` | `item_id`, `group_code`, `name` jsonb, `price_delta_uzs`, `is_default`, `min_select`, `max_select`, `is_available` |
| `allergens`, `menu_item_allergens` | справочник и связь |

Позиции с заказами не удаляются, а архивируются (`on delete restrict`).

## Заказы и доставка
| Таблица | Основные поля |
|---|---|
| `delivery_slots` | `starts_at`, `ends_at`, `capacity`, `booked` (0..capacity), `is_active` |
| `orders` | `code`, `user_id`, `type`(`delivery`,`pickup`), `status`(`new`,`preparing`,`ready`,`delivered`,`cancelled`), `slot_id`, `address`, `contact_name`, `contact_phone`, `comment`, `promotion_id`, `subtotal_uzs`, `delivery_uzs`, `discount_uzs`, `total_uzs`, `idempotency_key` unique |
| `order_items` | `order_id`, `menu_item_id`, `name_snapshot`, `unit_price_uzs`, `qty`>0, `modifiers` jsonb, `doneness`, `note` |
| `order_status_history` | `order_id`, `status`, `changed_by`, `changed_at` |

## Предзаказы
```sql
create type pre_order_status as enum
  ('pending_confirmation','confirmed','in_preparation','ready','served','cancelled');

create table pre_orders (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  user_id uuid references auth.users,
  menu_item_id uuid not null,  -- FK на menu_items
  portions int not null check (portions > 0),
  unit_price_uzs bigint not null check (unit_price_uzs >= 0),
  requested_serving_at timestamptz not null,
  minimum_preparation_hours int not null default 6 check (minimum_preparation_hours > 0),
  status pre_order_status not null default 'pending_confirmation',
  contact_name text not null,
  contact_phone text not null,
  comment text,
  idempotency_key uuid not null unique,
  created_at timestamptz not null default now(),
  check (requested_serving_at >= created_at + make_interval(hours => minimum_preparation_hours))
);
```
`preorder_windows`: `starts_at`, `ends_at`, `max_portions`, `is_closed`. Лимит проверяется в функции под блокировкой строки окна.

## Бронирование
| Таблица | Основные поля |
|---|---|
| `restaurant_zones` | `code`(`main_hall`,`bar`,`vip`,`terrace`), `name` jsonb, `is_active` |
| `restaurant_tables` | `number` unique, `zone_id`, `is_window`, `min_guests`, `capacity`, `map_x`, `map_y`, `is_active` |
| `reservations` | `code`, `user_id`, `table_id`, `guests`, `starts_at`, `ends_at`, `status`(`pending`,`confirmed`,`seated`,`completed`,`cancelled`,`no_show`), контакты, `comment`, `idempotency_key` |

```sql
create extension if not exists btree_gist;
alter table reservations add constraint reservations_no_overlap
  exclude using gist (table_id with =, tstzrange(starts_at, ends_at) with &&)
  where (status in ('pending','confirmed','seated'));
```

## Прочее
| Таблица | Основные поля |
|---|---|
| `promotions` | `code`, `percent` или `amount_uzs`, период, лимиты, `used` |
| `loyalty_transactions` | `user_id`, `order_id`, `points`, `reason`; unique(order_id, reason) |
| `loyalty_levels` | `name`, `threshold_points`, `benefits` |
| `feedback` | `user_id`, `order_id`, `category`, `rating` 1–5, `message`, `reply`, `status`, `is_published` |
| `notifications` | очередь (outbox): `user_id`, `channel`, `payload`, `attempts`, `sent_at` |
| `ai_conversations`, `ai_messages` | диалоги; срок хранения в настройках |
| `restaurant_settings` | `key`, `value` jsonb: длительность брони 2 ч, предзаказ 6 ч и выключатель, часы работы, AI |

## RLS
Включён на всех таблицах. Публично читаются видимое меню, переводы, цены, зоны, слоты. Гость видит только свои заказы, брони, предзаказы, отзывы, баллы, диалоги. `staff` — операционные таблицы, `admin` — всё. `roles` меняет только `admin`.

Серверные функции: `create_order`, `set_order_status`, `create_reservation`, `reschedule_reservation`, `cancel_reservation`, `get_busy_tables`, `create_pre_order`. `security definer` — только с `set search_path = ''`.
