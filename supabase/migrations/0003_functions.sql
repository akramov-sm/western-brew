-- Ошибки бизнес-логики возвращаются кодом в message (например no_tables_available).

create function public.require_user()
returns uuid language plpgsql stable set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'auth_required'; end if;
  return auth.uid();
end;
$$;

create function public.setting_int(p_key text, p_field text, p_default int)
returns int language sql stable security definer set search_path = '' as $$
  select coalesce((select (value ->> p_field)::int from public.restaurant_settings where key = p_key), p_default);
$$;

create function public.current_price(p_item uuid)
returns bigint language sql stable set search_path = '' as $$
  select price_uzs from public.menu_item_prices
  where item_id = p_item and valid_from <= now() order by valid_from desc, id desc limit 1;
$$;

-- Бронирование
create function public.get_busy_tables(p_starts timestamptz, p_ends timestamptz)
returns setof uuid language sql stable security definer set search_path = '' as $$
  select table_id from public.reservations
  where status in ('pending', 'confirmed', 'seated')
    and tstzrange(starts_at, ends_at) && tstzrange(p_starts, p_ends);
$$;

create function public.create_reservation(
  p_starts_at timestamptz, p_guests int, p_name text, p_phone text, p_key uuid,
  p_zone text default null, p_table uuid default null, p_window boolean default false, p_comment text default null
) returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := public.require_user();
  v_ends timestamptz := p_starts_at + make_interval(mins => public.setting_int('reservation', 'duration_minutes', 120));
  v_id uuid;
  v_table record;
begin
  select id into v_id from public.reservations where idempotency_key = p_key and user_id = v_user;
  if found then return v_id; end if;
  if p_starts_at <= now() then raise exception 'time_in_past'; end if;
  if p_guests is null or p_guests < 1 then raise exception 'invalid_guests'; end if;
  if coalesce(trim(p_name), '') = '' or coalesce(trim(p_phone), '') = '' then raise exception 'contact_required'; end if;

  for v_table in
    select t.id, z.code as zone from public.restaurant_tables t
    join public.restaurant_zones z on z.id = t.zone_id
    where t.is_active and z.is_active
      and p_guests between t.min_guests and t.capacity
      and (p_table is null or t.id = p_table)
      and (p_zone is null or z.code = p_zone)
      and (not p_window or t.is_window)
      -- VIP не назначается автоматически.
      and (p_table is not null or p_zone = 'vip' or z.code <> 'vip')
    order by t.capacity, t.priority, t.number
  loop
    begin
      insert into public.reservations
        (user_id, table_id, guests, starts_at, ends_at, status, contact_name, contact_phone, comment, idempotency_key)
      values
        (v_user, v_table.id, p_guests, p_starts_at, v_ends,
         case when v_table.zone = 'vip' then 'pending' else 'confirmed' end::public.reservation_status,
         p_name, p_phone, p_comment, p_key)
      returning id into v_id;
      return v_id;
    exception when exclusion_violation then
      null; -- стол только что заняли, пробуем следующий
    end;
  end loop;
  raise exception 'no_tables_available';
end;
$$;

create function public.cancel_reservation(p_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare v_user uuid := public.require_user();
begin
  update public.reservations set status = 'cancelled'
  where id = p_id and status in ('pending', 'confirmed')
    and (public.has_role('staff', 'admin') or (user_id = v_user and starts_at > now()));
  if not found then raise exception 'cannot_cancel'; end if;
end;
$$;

create function public.reschedule_reservation(p_id uuid, p_starts_at timestamptz)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := public.require_user();
  v_old public.reservations;
begin
  select * into v_old from public.reservations where id = p_id for update;
  if not found or v_old.status not in ('pending', 'confirmed')
     or not (v_old.user_id = v_user or public.has_role('staff', 'admin')) then
    raise exception 'cannot_reschedule';
  end if;
  if p_starts_at <= now() then raise exception 'time_in_past'; end if;
  begin
    update public.reservations
    set starts_at = p_starts_at, ends_at = p_starts_at + (v_old.ends_at - v_old.starts_at)
    where id = p_id;
  exception when exclusion_violation then
    raise exception 'no_tables_available'; -- старая бронь сохраняется
  end;
end;
$$;

-- Signature Pre-Order
create function public.create_pre_order(
  p_item uuid, p_portions int, p_serving_at timestamptz, p_name text, p_phone text, p_key uuid, p_comment text default null
) returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := public.require_user();
  v_hours int := public.setting_int('pre_order', 'minimum_hours', 6);
  v_id uuid;
  v_window record;
  v_taken int;
begin
  select id into v_id from public.pre_orders where idempotency_key = p_key and user_id = v_user;
  if found then return v_id; end if;
  if public.setting_int('pre_order', 'enabled', 1) = 0 then raise exception 'pre_order_disabled'; end if;
  if coalesce(trim(p_name), '') = '' or coalesce(trim(p_phone), '') = '' then raise exception 'contact_required'; end if;
  if not exists (select 1 from public.menu_items where id = p_item and preorder_only and is_available and archived_at is null) then
    raise exception 'item_unavailable';
  end if;
  if p_serving_at < now() + make_interval(hours => v_hours) then
    raise exception 'too_early' using detail = to_char(
      (now() + make_interval(hours => v_hours)) at time zone 'Asia/Tashkent', 'YYYY-MM-DD"T"HH24:MI:SS"+05:00"');
  end if;

  -- Блокировка окна не даёт параллельным заказам превысить лимит.
  for v_window in
    select * from public.preorder_windows where starts_at <= p_serving_at and ends_at > p_serving_at order by id for update
  loop
    if v_window.is_closed then raise exception 'interval_closed'; end if;
    select coalesce(sum(portions), 0) into v_taken from public.pre_orders
    where status <> 'cancelled' and requested_serving_at >= v_window.starts_at and requested_serving_at < v_window.ends_at;
    if v_window.max_portions is not null and v_taken + p_portions > v_window.max_portions then
      raise exception 'interval_full';
    end if;
  end loop;

  insert into public.pre_orders
    (user_id, menu_item_id, portions, unit_price_uzs, requested_serving_at, minimum_preparation_hours,
     contact_name, contact_phone, comment, idempotency_key)
  values
    (v_user, p_item, p_portions, public.current_price(p_item), p_serving_at, v_hours, p_name, p_phone, p_comment, p_key)
  returning id into v_id;
  return v_id;
end;
$$;

create function public.set_pre_order_status(p_id uuid, p_status public.pre_order_status)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := public.require_user();
  v_row public.pre_orders;
begin
  select * into v_row from public.pre_orders where id = p_id for update;
  if not found then raise exception 'not_found'; end if;
  if not public.has_role('staff', 'admin')
     and not (v_row.user_id = v_user and p_status = 'cancelled' and v_row.status = 'pending_confirmation') then
    raise exception 'forbidden';
  end if;
  if not (
    (v_row.status = 'pending_confirmation' and p_status in ('confirmed', 'cancelled')) or
    (v_row.status = 'confirmed' and p_status in ('in_preparation', 'cancelled')) or
    (v_row.status = 'in_preparation' and p_status in ('ready', 'cancelled')) or
    (v_row.status = 'ready' and p_status in ('served', 'cancelled'))
  ) then raise exception 'invalid_transition'; end if;
  update public.pre_orders set status = p_status where id = p_id;
end;
$$;

-- Заказы: цены берутся только из базы
create function public.create_order(
  p_type public.order_type, p_items jsonb, p_name text, p_phone text, p_key uuid,
  p_slot uuid default null, p_address text default null, p_comment text default null
) returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := public.require_user();
  v_id uuid;
  v_line jsonb;
  v_item public.menu_items;
  v_name text;
  v_total bigint;
begin
  select id into v_id from public.orders where idempotency_key = p_key and user_id = v_user;
  if found then return v_id; end if;
  if coalesce(trim(p_name), '') = '' or coalesce(trim(p_phone), '') = '' then raise exception 'contact_required'; end if;
  if jsonb_typeof(p_items) is distinct from 'array' or jsonb_array_length(p_items) not between 1 and 50 then
    raise exception 'invalid_items';
  end if;
  if p_type = 'delivery' and (coalesce(trim(p_address), '') = '' or p_slot is null) then
    raise exception 'address_and_slot_required';
  end if;
  if p_slot is not null then
    update public.delivery_slots set booked = booked + 1
    where id = p_slot and is_active and booked < capacity and starts_at > now();
    if not found then raise exception 'slot_unavailable'; end if;
  end if;

  insert into public.orders (user_id, type, slot_id, address, contact_name, contact_phone, comment, idempotency_key)
  values (v_user, p_type, p_slot, p_address, p_name, p_phone, p_comment, p_key)
  returning id into v_id;

  for v_line in select * from jsonb_array_elements(p_items) loop
    select * into v_item from public.menu_items
    where id = (v_line ->> 'item_id')::uuid and is_available and archived_at is null and not preorder_only;
    if not found then raise exception 'item_unavailable'; end if;
    if v_line ->> 'doneness' is not null and not v_item.supports_doneness then raise exception 'invalid_doneness'; end if;
    select name into v_name from public.menu_item_translations where item_id = v_item.id and locale = 'en';
    insert into public.order_items (order_id, menu_item_id, name_snapshot, unit_price_uzs, qty, doneness, note)
    values (v_id, v_item.id, v_name, public.current_price(v_item.id), (v_line ->> 'qty')::int,
            v_line ->> 'doneness', v_line ->> 'note');
  end loop;

  select sum(unit_price_uzs * qty) into v_total from public.order_items where order_id = v_id;
  update public.orders set subtotal_uzs = v_total, total_uzs = v_total where id = v_id;
  insert into public.order_status_history (order_id, status, changed_by) values (v_id, 'new', v_user);
  return v_id;
end;
$$;

create function public.set_order_status(p_id uuid, p_status public.order_status)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := public.require_user();
  v_row public.orders;
begin
  select * into v_row from public.orders where id = p_id for update;
  if not found then raise exception 'not_found'; end if;
  if not public.has_role('staff', 'admin')
     and not (v_row.user_id = v_user and p_status = 'cancelled' and v_row.status = 'new') then
    raise exception 'forbidden';
  end if;
  if not (
    (v_row.status = 'new' and p_status in ('preparing', 'cancelled')) or
    (v_row.status = 'preparing' and p_status in ('ready', 'cancelled')) or
    (v_row.status = 'ready' and p_status in ('delivered', 'cancelled'))
  ) then raise exception 'invalid_transition'; end if;
  update public.orders set status = p_status where id = p_id;
  if p_status = 'cancelled' and v_row.slot_id is not null then
    update public.delivery_slots set booked = greatest(booked - 1, 0) where id = v_row.slot_id;
  end if;
  insert into public.order_status_history (order_id, status, changed_by) values (p_id, p_status, v_user);
end;
$$;

-- Функции по умолчанию доступны всем: оставляем только нужное.
revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on all functions in schema public to service_role;
grant execute on function public.has_role(public.app_role[]) to anon, authenticated;
grant execute on function public.get_busy_tables(timestamptz, timestamptz) to anon, authenticated;
grant execute on function
  public.create_reservation(timestamptz, int, text, text, uuid, text, uuid, boolean, text),
  public.cancel_reservation(uuid),
  public.reschedule_reservation(uuid, timestamptz),
  public.create_pre_order(uuid, int, timestamptz, text, text, uuid, text),
  public.set_pre_order_status(uuid, public.pre_order_status),
  public.create_order(public.order_type, jsonb, text, text, uuid, uuid, text, text),
  public.set_order_status(uuid, public.order_status)
to authenticated;
