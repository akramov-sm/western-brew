create function public.require_admin()
returns void language plpgsql stable set search_path = '' as $$
begin
  if auth.uid() is null or not public.has_role('admin') then raise exception 'forbidden'; end if;
end;
$$;

create function public.admin_save_item(
  p_id uuid, p_slug text, p_category uuid, p_names jsonb, p_ingredients jsonb, p_portion int, p_unit text, p_price bigint
) returns uuid language plpgsql security definer set search_path = '' as $$
declare v_id uuid := p_id;
begin
  perform public.require_admin();
  if coalesce(trim(p_names ->> 'en'), '') = '' or p_price is null or p_price < 0 then raise exception 'invalid_item'; end if;
  if v_id is null then
    insert into public.menu_items (category_id, slug, position, portion_value, portion_unit)
    values (p_category, p_slug, (select coalesce(max(position), 0) + 1 from public.menu_items where category_id = p_category), p_portion, p_unit)
    returning id into v_id;
  else
    update public.menu_items set category_id = p_category, portion_value = p_portion, portion_unit = p_unit where id = v_id;
  end if;
  insert into public.menu_item_translations (item_id, locale, name)
  select v_id, key, coalesce(nullif(trim(value), ''), p_names ->> 'en') from jsonb_each_text(p_names)
  on conflict (item_id, locale) do update set name = excluded.name;
  delete from public.menu_item_ingredients where item_id = v_id;
  insert into public.menu_item_ingredients (item_id, position, name)
  select v_id, ordinality - 1, value from jsonb_array_elements(p_ingredients) with ordinality;
  if public.current_price(v_id) is distinct from p_price then
    insert into public.menu_item_prices (item_id, price_uzs, status) values (v_id, p_price, 'approved');
  end if;
  return v_id;
end;
$$;

create function public.admin_set_staff(p_email text, p_enabled boolean)
returns void language plpgsql security definer set search_path = '' as $$
declare v_user uuid;
begin
  perform public.require_admin();
  select id into v_user from auth.users where lower(email) = lower(trim(p_email));
  if v_user is null then raise exception 'user_not_found'; end if;
  if p_enabled then
    insert into public.roles (user_id, role) values (v_user, 'staff') on conflict do nothing;
  else
    delete from public.roles where user_id = v_user and role = 'staff';
  end if;
end;
$$;

create function public.admin_customers()
returns table (user_id uuid, email text, name text, phone text, is_staff boolean, orders bigint, spent_uzs bigint)
language plpgsql stable security definer set search_path = '' as $$
begin
  perform public.require_admin();
  return query
  select u.id, u.email::text,
    coalesce(p.name, (select o.contact_name from public.orders o where o.user_id = u.id order by o.created_at desc limit 1)),
    coalesce(p.phone, (select o.contact_phone from public.orders o where o.user_id = u.id order by o.created_at desc limit 1)),
    exists (select 1 from public.roles r where r.user_id = u.id and r.role = 'staff'),
    (select count(*) from public.orders o where o.user_id = u.id and o.status <> 'cancelled'),
    (select coalesce(sum(o.total_uzs), 0)::bigint from public.orders o where o.user_id = u.id and o.status = 'delivered')
  from auth.users u left join public.profiles p on p.user_id = u.id
  order by 6 desc, 2;
end;
$$;

drop function public.create_order(public.order_type, jsonb, text, text, uuid, uuid, text, text);
create function public.create_order(
  p_type public.order_type, p_items jsonb, p_name text, p_phone text, p_key uuid,
  p_slot uuid default null, p_address text default null, p_comment text default null, p_promo text default null
) returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := public.require_user();
  v_id uuid;
  v_line jsonb;
  v_item public.menu_items;
  v_name text;
  v_total bigint;
  v_promo public.promotions;
  v_discount bigint := 0;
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
  if coalesce(trim(p_promo), '') <> '' then
    update public.promotions set used = used + 1
    where code = upper(trim(p_promo)) and now() >= starts_at and now() < ends_at and (max_uses is null or used < max_uses)
    returning * into v_promo;
    if not found then raise exception 'promo_invalid'; end if;
    v_discount := least(v_total, coalesce(v_promo.amount_uzs, v_total * v_promo.percent / 100));
  end if;
  update public.orders set subtotal_uzs = v_total, discount_uzs = v_discount, total_uzs = v_total - v_discount,
    promotion_id = v_promo.id where id = v_id;
  insert into public.order_status_history (order_id, status, changed_by) values (v_id, 'new', v_user);
  return v_id;
end;
$$;

create or replace function public.set_order_status(p_id uuid, p_status public.order_status)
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
  if p_status = 'cancelled' and v_row.promotion_id is not null then
    update public.promotions set used = greatest(used - 1, 0) where id = v_row.promotion_id;
  end if;
  insert into public.order_status_history (order_id, status, changed_by) values (p_id, p_status, v_user);
end;
$$;

revoke execute on function public.require_admin(), public.admin_save_item(uuid, text, uuid, jsonb, jsonb, int, text, bigint),
  public.admin_set_staff(text, boolean), public.admin_customers(),
  public.create_order(public.order_type, jsonb, text, text, uuid, uuid, text, text, text) from public, anon, authenticated;
grant execute on function public.admin_save_item(uuid, text, uuid, jsonb, jsonb, int, text, bigint),
  public.admin_set_staff(text, boolean), public.admin_customers(),
  public.create_order(public.order_type, jsonb, text, text, uuid, uuid, text, text, text) to authenticated;
grant execute on function public.require_admin(), public.admin_save_item(uuid, text, uuid, jsonb, jsonb, int, text, bigint),
  public.admin_set_staff(text, boolean), public.admin_customers(),
  public.create_order(public.order_type, jsonb, text, text, uuid, uuid, text, text, text) to service_role;
