-- security definer нужен, чтобы политики могли читать roles без рекурсии RLS.
create function public.has_role(variadic wanted public.app_role[])
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.roles r where r.user_id = (select auth.uid()) and r.role = any (wanted));
$$;

create function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (user_id) values (new.id);
  insert into public.roles (user_id, role) values (new.id, 'customer');
  return new;
end;
$$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Права выдаются явно: сначала забираем всё, что могло быть выдано по умолчанию.
do $$
declare t text;
begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant all on public.%I to service_role', t);
  end loop;
end;
$$;

-- Публичное чтение
grant select on
  public.menu_categories, public.menu_items, public.menu_item_translations, public.menu_item_ingredients,
  public.menu_item_images, public.menu_item_prices, public.menu_item_nutrition, public.menu_item_modifiers,
  public.allergens, public.menu_item_allergens, public.delivery_slots, public.preorder_windows,
  public.restaurant_zones, public.restaurant_tables, public.loyalty_levels, public.restaurant_settings
to anon, authenticated;

create policy read on public.menu_categories for select using (is_visible);
create policy read on public.menu_items for select using (archived_at is null);
create policy read on public.menu_item_translations for select using (true);
create policy read on public.menu_item_ingredients for select using (true);
create policy read on public.menu_item_images for select using (true);
create policy read on public.menu_item_prices for select using (valid_from <= now());
create policy read on public.menu_item_nutrition for select using (true);
create policy read on public.menu_item_modifiers for select using (true);
create policy read on public.allergens for select using (true);
create policy read on public.menu_item_allergens for select using (true);
create policy read on public.delivery_slots for select using (is_active);
create policy read on public.preorder_windows for select using (true);
create policy read on public.restaurant_zones for select using (is_active);
create policy read on public.restaurant_tables for select using (is_active);
create policy read on public.loyalty_levels for select using (true);
create policy read on public.restaurant_settings for select using (is_public);

-- Управление каталогом и настройками: только admin
do $$
declare t text;
begin
  foreach t in array array[
    'menu_categories', 'menu_items', 'menu_item_translations', 'menu_item_ingredients', 'menu_item_images',
    'menu_item_prices', 'menu_item_nutrition', 'menu_item_modifiers', 'allergens', 'menu_item_allergens',
    'delivery_slots', 'preorder_windows', 'restaurant_zones', 'restaurant_tables', 'loyalty_levels',
    'restaurant_settings', 'promotions', 'roles'
  ] loop
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format(
      'create policy admin_all on public.%I for all to authenticated using (public.has_role(''admin'')) with check (public.has_role(''admin''))', t);
  end loop;
end;
$$;
create policy own_read on public.roles for select to authenticated using (user_id = (select auth.uid()));

-- Свой профиль: telegram_id меняет только сервер
grant select on public.profiles to authenticated;
grant update (name, phone, locale, notify_prefs) on public.profiles to authenticated;
create policy own_read on public.profiles for select to authenticated
  using (user_id = (select auth.uid()) or public.has_role('staff', 'admin'));
create policy own_update on public.profiles for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

grant select, insert, delete on public.favorites to authenticated;
create policy own_all on public.favorites for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- Заказы, брони, предзаказы: только чтение; изменения идут через функции
grant select on public.orders, public.order_items, public.order_status_history, public.pre_orders,
  public.reservations, public.loyalty_transactions, public.notifications,
  public.ai_conversations, public.ai_messages to authenticated;

create policy read on public.orders for select to authenticated
  using (user_id = (select auth.uid()) or public.has_role('staff', 'admin'));
create policy read on public.pre_orders for select to authenticated
  using (user_id = (select auth.uid()) or public.has_role('staff', 'admin'));
create policy read on public.reservations for select to authenticated
  using (user_id = (select auth.uid()) or public.has_role('staff', 'admin'));
create policy read on public.order_items for select to authenticated
  using (exists (select 1 from public.orders o where o.id = order_id));
create policy read on public.order_status_history for select to authenticated
  using (exists (select 1 from public.orders o where o.id = order_id));
create policy read on public.loyalty_transactions for select to authenticated
  using (user_id = (select auth.uid()) or public.has_role('admin'));
create policy read on public.notifications for select to authenticated
  using (user_id = (select auth.uid()) or public.has_role('admin'));
create policy read on public.ai_conversations for select to authenticated
  using (user_id = (select auth.uid()) or public.has_role('admin'));
create policy read on public.ai_messages for select to authenticated
  using (exists (select 1 from public.ai_conversations c where c.id = conversation_id));

grant select, insert on public.feedback to authenticated;
grant update (reply, status, is_published) on public.feedback to authenticated;
create policy read on public.feedback for select to authenticated
  using (user_id = (select auth.uid()) or public.has_role('staff', 'admin'));
create policy own_insert on public.feedback for insert to authenticated
  with check (
    user_id = (select auth.uid()) and status = 'new' and reply is null and not is_published
    and (order_id is null or exists (select 1 from public.orders o where o.id = order_id and o.user_id = (select auth.uid())))
  );
create policy staff_update on public.feedback for update to authenticated
  using (public.has_role('staff', 'admin')) with check (public.has_role('staff', 'admin'));
