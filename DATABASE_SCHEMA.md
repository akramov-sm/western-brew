# Схема БД (проект, ещё не выполнялась на сервере)

Перед миграцией проверить по Skill `supabase-postgres-best-practices`. Деньги — `bigint` в сумах, время — `timestamptz`. Переводы — `jsonb` вида `{"ru":"…","uz":"…","en":"…"}`.

## Ядро
```sql
create extension if not exists btree_gist;

create type staff_role as enum ('admin','manager','kitchen','courier');
create type reservation_status as enum ('pending','confirmed','seated','completed','cancelled','no_show');
create type order_type as enum ('delivery','pickup','dine_in');
create type order_status as enum ('new','accepted','preparing','ready','delivering','completed','cancelled');

create table staff (
  user_id uuid primary key references auth.users on delete cascade,
  role staff_role not null
);

create table customers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique references auth.users on delete set null,
  telegram_id bigint unique,
  name text not null,
  phone text,
  created_at timestamptz not null default now()
);

create table tables (
  id uuid primary key default gen_random_uuid(),
  label text not null unique,
  zone text not null check (zone in ('main_hall','bar','vip','terrace')),
  is_window boolean not null default false,
  min_guests int not null default 1 check (min_guests > 0),
  capacity int not null check (capacity >= min_guests),
  priority int not null default 0,
  map_x numeric not null,
  map_y numeric not null,
  is_active boolean not null default true
);

create table reservations (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  customer_id uuid not null references customers,
  table_id uuid not null references tables,
  guests int not null check (guests > 0),
  starts_at timestamptz not null,
  ends_at timestamptz not null check (ends_at > starts_at),
  status reservation_status not null default 'confirmed',
  idempotency_key uuid not null unique,
  created_at timestamptz not null default now(),
  exclude using gist (
    table_id with =,
    tstzrange(starts_at, ends_at) with &&
  ) where (status in ('pending','confirmed','seated'))
);
create index on reservations (customer_id);
create index on reservations (starts_at);
```

## Меню
```sql
create table categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name jsonb not null,
  position int not null default 0,
  is_visible boolean not null default true
);

create table dishes (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references categories,
  name jsonb not null,
  description jsonb not null default '{}',
  ingredients jsonb not null default '{}',
  image_path text,
  price_uzs bigint not null check (price_uzs >= 0),
  portion_value int check (portion_value > 0),
  portion_unit text check (portion_unit in ('g','ml')),
  kcal int check (kcal >= 0),
  protein_g numeric(6,1) check (protein_g >= 0),
  fat_g numeric(6,1) check (fat_g >= 0),
  carbs_g numeric(6,1) check (carbs_g >= 0),
  tags text[] not null default '{}',
  is_available boolean not null default true,
  archived_at timestamptz
);
create index on dishes (category_id);

create table allergens (code text primary key, name jsonb not null);
create table dish_allergens (
  dish_id uuid references dishes on delete cascade,
  allergen_code text references allergens,
  primary key (dish_id, allergen_code)
);
```

## Заказы, скидки, отзывы
```sql
create table order_slots (
  id uuid primary key default gen_random_uuid(),
  type order_type not null,
  starts_at timestamptz not null,
  capacity int not null check (capacity >= 0),
  booked int not null default 0 check (booked between 0 and capacity),
  unique (type, starts_at)
);

create table delivery_zones (
  id uuid primary key default gen_random_uuid(),
  name jsonb not null,
  fee_uzs bigint not null check (fee_uzs >= 0),
  min_total_uzs bigint not null default 0,
  is_active boolean not null default true
);

create table promo_codes (
  code text primary key,
  percent int check (percent between 1 and 100),
  amount_uzs bigint check (amount_uzs > 0),
  min_total_uzs bigint not null default 0,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  max_uses int,
  used int not null default 0,
  per_customer int not null default 1,
  check ((percent is null) <> (amount_uzs is null)),
  check (max_uses is null or used <= max_uses)
);

create table orders (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  customer_id uuid not null references customers,
  type order_type not null,
  status order_status not null default 'new',
  slot_id uuid references order_slots,
  zone_id uuid references delivery_zones,
  courier_id uuid references staff,
  address text,
  promo_code text references promo_codes,
  subtotal_uzs bigint not null,
  delivery_uzs bigint not null default 0,
  discount_uzs bigint not null default 0,
  total_uzs bigint not null check (total_uzs >= 0),
  idempotency_key uuid not null unique,
  accepted_at timestamptz,
  created_at timestamptz not null default now()
);
create index on orders (customer_id);
create index on orders (status, created_at);

create table order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders on delete cascade,
  dish_id uuid not null references dishes,
  qty int not null check (qty > 0),
  unit_price_uzs bigint not null,
  note text
);
create index on order_items (order_id);

create table order_status_history (
  id bigint generated always as identity primary key,
  order_id uuid not null references orders on delete cascade,
  status order_status not null,
  changed_by uuid,
  changed_at timestamptz not null default now()
);

create table loyalty_ledger (
  id bigint generated always as identity primary key,
  customer_id uuid not null references customers,
  order_id uuid references orders,
  points int not null,
  reason text not null check (reason in ('earn','spend','reversal','adjust')),
  created_at timestamptz not null default now(),
  unique (order_id, reason)
);

create table feedback (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references customers,
  order_id uuid unique references orders,
  reservation_id uuid unique references reservations,
  rating int not null check (rating between 1 and 5),
  body text,
  status text not null default 'new' check (status in ('new','in_progress','resolved')),
  created_at timestamptz not null default now(),
  check ((order_id is null) <> (reservation_id is null))
);

create table settings (key text primary key, value jsonb not null);

create table notification_outbox (
  id bigint generated always as identity primary key,
  chat_id bigint not null,
  payload jsonb not null,
  attempts int not null default 0,
  send_after timestamptz not null default now(),
  sent_at timestamptz
);
```

## RLS
Включить на **всех** таблицах; без политики доступа нет.
| Данные | Гость | Персонал |
|---|---|---|
| категории, блюда, аллергены, столы, зоны, слоты | чтение активных | изменение: admin, manager |
| брони, заказы, баллы, отзывы | только свои | admin, manager; kitchen и courier — через ограниченные view |
| промокоды, настройки, outbox, staff | нет | admin (manager — промокоды) |

Занятость столов отдавать функцией, которая возвращает только `table_id`, без данных гостей.

## Серверные функции (написать на этапе миграций)
`get_busy_tables`, `create_reservation`, `reschedule_reservation`, `cancel_reservation`, `create_order`, `set_order_status`.
`security definer` — только с `set search_path = ''` и проверкой прав внутри.
