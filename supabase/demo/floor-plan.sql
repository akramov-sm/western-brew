insert into public.restaurant_tables (number, zone_id, is_window, min_guests, capacity, map_x, map_y)
select v.n, z.id, v.w, v.mn, v.cap, v.x, v.y from (values
(1,'main_hall',true,1,2,0,0),(2,'main_hall',true,1,2,1,0),(3,'main_hall',false,1,4,2,0),(4,'main_hall',false,1,4,0,1),(5,'main_hall',false,2,6,1,1),(6,'main_hall',false,4,8,2,1),
(7,'bar',false,1,2,0,0),(8,'bar',false,1,2,1,0),(9,'bar',false,1,2,2,0),(10,'vip',false,4,10,1,0),
(11,'terrace',false,1,2,0,0),(12,'terrace',false,1,4,1,0),(13,'terrace',false,1,4,2,0),(14,'terrace',false,2,6,1,1)
) v(n,code,w,mn,cap,x,y) join public.restaurant_zones z on z.code = v.code on conflict (number) do nothing;
insert into public.restaurant_settings (key, value, is_public) values ('floor_plan', '{"demo":true}', true) on conflict (key) do nothing;
