insert into storage.buckets (id, name, public) values ('menu', 'menu', true) on conflict (id) do nothing;

create policy "menu images read" on storage.objects for select using (bucket_id = 'menu');
create policy "menu images admin insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'menu' and public.has_role('admin'));
create policy "menu images admin update" on storage.objects for update to authenticated
  using (bucket_id = 'menu' and public.has_role('admin'));
create policy "menu images admin delete" on storage.objects for delete to authenticated
  using (bucket_id = 'menu' and public.has_role('admin'));
