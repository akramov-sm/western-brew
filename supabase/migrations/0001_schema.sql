create schema if not exists extensions;
create extension if not exists btree_gist with schema extensions;

create type public.app_role as enum ('customer', 'staff', 'admin');
create type public.order_type as enum ('delivery', 'pickup');
create type public.order_status as enum ('new', 'preparing', 'ready', 'delivered', 'cancelled');
create type public.reservation_status as enum ('pending', 'confirmed', 'seated', 'completed', 'cancelled', 'no_show');
create type public.pre_order_status as enum ('pending_confirmation', 'confirmed', 'in_preparation', 'ready', 'served', 'cancelled');

-- Пользователи
create table public.profiles (
  user_id uuid primary key references auth.users on delete cascade,
  name text,
  phone text,
  telegram_id bigint unique,
  locale text not null default 'ru' check (locale in ('ru', 'uz', 'en')),
  notify_prefs jsonb not null default '{}'
);
create table public.roles (
  user_id uuid not null references auth.users on delete cascade,
  role public.app_role not null,
  primary key (user_id, role)
);

-- Меню
create table public.menu_categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name jsonb not null,
  position int not null default 0,
  is_visible boolean not null default true
);
create table public.menu_items (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references public.menu_categories on delete restrict,
  slug text not null unique,
  position int not null default 0,
  portion_value int check (portion_value > 0),
  portion_unit text check (portion_unit in ('g', 'ml')),
  is_available boolean not null default true,
  labels text[] not null default '{}',
  supports_doneness boolean not null default false,
  preorder_only boolean not null default false,
  prep_minutes int check (prep_minutes >= 0),
  archived_at timestamptz
);
create index on public.menu_items (category_id);
create table public.menu_item_translations (
  item_id uuid not null references public.menu_items on delete cascade,
  locale text not null check (locale in ('ru', 'uz', 'en')),
  name text not null,
  description text not null default '',
  primary key (item_id, locale)
);
create table public.menu_item_ingredients (
  item_id uuid not null references public.menu_items on delete cascade,
  position int not null,
  name jsonb not null,
  primary key (item_id, position)
);
create table public.menu_item_images (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null references public.menu_items on delete cascade,
  path text not null,
  alt jsonb not null default '{}',
  is_primary boolean not null default false,
  position int not null default 0
);
create unique index on public.menu_item_images (item_id) where is_primary;
create table public.menu_item_prices (
  id bigint generated always as identity primary key,
  item_id uuid not null references public.menu_items on delete cascade,
  price_uzs bigint not null check (price_uzs >= 0),
  status text not null default 'preliminary' check (status in ('preliminary', 'approved')),
  valid_from timestamptz not null default now()
);
create index on public.menu_item_prices (item_id, valid_from desc);
create table public.menu_item_nutrition (
  item_id uuid primary key references public.menu_items on delete cascade,
  kcal int check (kcal >= 0),
  protein_g numeric(6, 1) check (protein_g >= 0),
  fat_g numeric(6, 1) check (fat_g >= 0),
  carbs_g numeric(6, 1) check (carbs_g >= 0),
  is_verified boolean not null default false
);
create table public.menu_item_modifiers (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null references public.menu_items on delete cascade,
  group_code text not null,
  name jsonb not null,
  price_delta_uzs bigint not null default 0,
  is_default boolean not null default false,
  min_select int not null default 0,
  max_select int not null default 1 check (max_select >= min_select),
  is_available boolean not null default true
);
create table public.allergens (code text primary key, name jsonb not null);
create table public.menu_item_allergens (
  item_id uuid not null references public.menu_items on delete cascade,
  allergen_code text not null references public.allergens,
  primary key (item_id, allergen_code)
);
create table public.favorites (
  user_id uuid not null references auth.users on delete cascade,
  menu_item_id uuid not null references public.menu_items on delete cascade,
  primary key (user_id, menu_item_id)
);

-- Заказы
create table public.delivery_slots (
  id uuid primary key default gen_random_uuid(),
  starts_at timestamptz not null unique,
  ends_at timestamptz not null check (ends_at > starts_at),
  capacity int not null check (capacity >= 0),
  booked int not null default 0 check (booked >= 0),
  is_active boolean not null default true,
  check (booked <= capacity)
);
create table public.promotions (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  percent int check (percent between 1 and 100),
  amount_uzs bigint check (amount_uzs > 0),
  starts_at timestamptz not null,
  ends_at timestamptz not null check (ends_at > starts_at),
  max_uses int,
  used int not null default 0,
  check ((percent is null) <> (amount_uzs is null))
);
create table public.orders (
  id uuid primary key default gen_random_uuid(),
  code text not null unique default upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10)),
  user_id uuid not null references auth.users,
  type public.order_type not null,
  status public.order_status not null default 'new',
  slot_id uuid references public.delivery_slots,
  address text,
  contact_name text not null,
  contact_phone text not null,
  comment text,
  promotion_id uuid references public.promotions,
  subtotal_uzs bigint not null default 0,
  delivery_uzs bigint not null default 0,
  discount_uzs bigint not null default 0,
  total_uzs bigint not null default 0 check (total_uzs >= 0),
  idempotency_key uuid not null unique,
  created_at timestamptz not null default now(),
  check (type <> 'delivery' or (address is not null and slot_id is not null))
);
create index on public.orders (user_id);
create index on public.orders (status, created_at);
create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders on delete cascade,
  menu_item_id uuid not null references public.menu_items on delete restrict,
  name_snapshot text not null,
  unit_price_uzs bigint not null check (unit_price_uzs >= 0),
  qty int not null check (qty between 1 and 50),
  modifiers jsonb not null default '[]',
  doneness text check (doneness in ('rare', 'medium_rare', 'medium', 'medium_well', 'well_done')),
  note text
);
create index on public.order_items (order_id);
create table public.order_status_history (
  id bigint generated always as identity primary key,
  order_id uuid not null references public.orders on delete cascade,
  status public.order_status not null,
  changed_by uuid,
  changed_at timestamptz not null default now()
);

-- Предзаказы
create table public.pre_orders (
  id uuid primary key default gen_random_uuid(),
  code text not null unique default upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10)),
  user_id uuid not null references auth.users,
  menu_item_id uuid not null references public.menu_items on delete restrict,
  portions int not null check (portions between 1 and 20),
  unit_price_uzs bigint not null check (unit_price_uzs >= 0),
  requested_serving_at timestamptz not null,
  minimum_preparation_hours int not null default 6 check (minimum_preparation_hours > 0),
  status public.pre_order_status not null default 'pending_confirmation',
  contact_name text not null,
  contact_phone text not null,
  comment text,
  idempotency_key uuid not null unique,
  created_at timestamptz not null default now(),
  check (requested_serving_at >= created_at + make_interval(hours => minimum_preparation_hours))
);
create index on public.pre_orders (user_id);
create index on public.pre_orders (requested_serving_at);
create table public.preorder_windows (
  id uuid primary key default gen_random_uuid(),
  starts_at timestamptz not null,
  ends_at timestamptz not null check (ends_at > starts_at),
  max_portions int check (max_portions >= 0),
  is_closed boolean not null default false
);

-- Бронирование
create table public.restaurant_zones (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code in ('main_hall', 'bar', 'vip', 'terrace')),
  name jsonb not null,
  is_active boolean not null default true
);
create table public.restaurant_tables (
  id uuid primary key default gen_random_uuid(),
  number int not null unique,
  zone_id uuid not null references public.restaurant_zones,
  is_window boolean not null default false,
  min_guests int not null default 1 check (min_guests > 0),
  capacity int not null check (capacity >= min_guests),
  priority int not null default 0,
  map_x numeric not null,
  map_y numeric not null,
  is_active boolean not null default true
);
create table public.reservations (
  id uuid primary key default gen_random_uuid(),
  code text not null unique default upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10)),
  user_id uuid not null references auth.users,
  table_id uuid not null references public.restaurant_tables,
  guests int not null check (guests > 0),
  starts_at timestamptz not null,
  ends_at timestamptz not null check (ends_at > starts_at),
  status public.reservation_status not null default 'confirmed',
  contact_name text not null,
  contact_phone text not null,
  comment text,
  idempotency_key uuid not null unique,
  created_at timestamptz not null default now(),
  constraint reservations_no_overlap
    exclude using gist (table_id with =, tstzrange(starts_at, ends_at) with &&)
    where (status in ('pending', 'confirmed', 'seated'))
);
create index on public.reservations (user_id);
create index on public.reservations (starts_at);

-- Клиенты, уведомления, AI, настройки
create table public.loyalty_levels (
  id uuid primary key default gen_random_uuid(),
  name jsonb not null,
  threshold_points int not null unique check (threshold_points >= 0),
  benefits jsonb not null default '{}'
);
create table public.loyalty_transactions (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users,
  order_id uuid references public.orders,
  points int not null check (points <> 0),
  reason text not null check (reason in ('earn', 'spend', 'reversal', 'adjust')),
  created_at timestamptz not null default now(),
  unique (order_id, reason)
);
create table public.feedback (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users,
  order_id uuid references public.orders,
  category text not null check (category in ('food', 'service', 'delivery', 'booking', 'other')),
  rating int not null check (rating between 1 and 5),
  message text not null default '' check (length(message) <= 2000),
  reply text,
  status text not null default 'new' check (status in ('new', 'in_progress', 'resolved')),
  is_published boolean not null default false,
  created_at timestamptz not null default now()
);
create table public.notifications (
  id bigint generated always as identity primary key,
  user_id uuid references auth.users on delete cascade,
  channel text not null check (channel in ('telegram', 'email', 'site')),
  payload jsonb not null,
  attempts int not null default 0,
  send_after timestamptz not null default now(),
  sent_at timestamptz
);
create table public.ai_conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users on delete cascade,
  locale text not null default 'ru',
  created_at timestamptz not null default now()
);
create table public.ai_messages (
  id bigint generated always as identity primary key,
  conversation_id uuid not null references public.ai_conversations on delete cascade,
  role text not null check (role in ('user', 'assistant', 'tool')),
  content text not null,
  created_at timestamptz not null default now()
);
create table public.restaurant_settings (
  key text primary key,
  value jsonb not null,
  is_public boolean not null default false
);
