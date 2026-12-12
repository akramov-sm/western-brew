create function public.set_reservation_status(p_id uuid, p_status public.reservation_status)
returns void language plpgsql security definer set search_path = '' as $$
declare v_old public.reservation_status;
begin
  if auth.uid() is null or not public.has_role('staff', 'admin') then raise exception 'forbidden'; end if;
  select status into v_old from public.reservations where id = p_id for update;
  if not found then raise exception 'not_found'; end if;
  if not (
    (v_old = 'pending' and p_status in ('confirmed', 'cancelled')) or
    (v_old = 'confirmed' and p_status in ('seated', 'cancelled', 'no_show')) or
    (v_old = 'seated' and p_status = 'completed')
  ) then raise exception 'invalid_transition'; end if;
  update public.reservations set status = p_status where id = p_id;
end;
$$;
revoke execute on function public.set_reservation_status(uuid, public.reservation_status) from public, anon;
grant execute on function public.set_reservation_status(uuid, public.reservation_status) to authenticated, service_role;
