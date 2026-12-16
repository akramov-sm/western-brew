// Прогоняет миграции, seed и проверки правил на локальном Postgres (PGlite).
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { btree_gist } from "@electric-sql/pglite/contrib/btree_gist";

const read = (path) => readFileSync(new URL(`../supabase/${path}`, import.meta.url), "utf8");
const db = new PGlite({ extensions: { btree_gist } });
await db.exec(read("tests/stubs.sql"));
for (const file of readdirSync(new URL("../supabase/migrations", import.meta.url)).sort()) {
  await db.exec(read(`migrations/${file}`));
}
await db.exec(read("seed.sql"));
await db.exec(read("seed.sql")); // повторный запуск не должен ничего дублировать

const one = async (sql, params) => Object.values((await db.query(sql, params)).rows[0] ?? {})[0];
const [alice, bob, chef, boss] = [randomUUID(), randomUUID(), randomUUID(), randomUUID()];
for (const id of [alice, bob, chef, boss]) await db.query("insert into auth.users (id) values ($1)", [id]);
await db.query("insert into public.roles values ($1, 'staff'), ($2, 'admin')", [chef, boss]);

const as = async (user) => {
  await db.exec("reset role");
  await db.query("select set_config('request.jwt.claim.sub', $1, false)", [user ?? ""]);
  await db.exec(`set role ${user ? "authenticated" : "anon"}`);
};
const admin = async () => db.exec("reset role");
const fails = (promise, message) => assert.rejects(promise, (error) => error.message.includes(message), message);

let passed = 0;
const check = async (name, run) => {
  await run();
  passed += 1;
  console.log(`ok - ${name}`);
};

const later = (hours) => new Date(Date.now() + hours * 3_600_000).toISOString();
const itemId = (slug) => one("select id from public.menu_items where slug = $1", [slug]);

await check("seed: 188 позиций, 12 категорий, одна цена на позицию", async () => {
  assert.equal(await one("select count(*)::int from public.menu_items"), 188);
  assert.equal(await one("select count(*)::int from public.menu_categories"), 12);
  assert.equal(await one("select count(*)::int from public.menu_item_prices"), 188);
});

await check("RLS включён на всех таблицах", async () => {
  assert.equal(await one("select count(*)::int from pg_tables where schemaname = 'public' and not rowsecurity"), 0);
});

await check("гость читает меню, но не пишет и не видит заказы", async () => {
  await as(null);
  assert.equal(await one("select count(*)::int from public.menu_items"), 188);
  await fails(db.query("update public.menu_item_prices set price_uzs = 1"), "permission denied");
  await fails(db.query("select * from public.orders"), "permission denied");
  await fails(db.query("select public.create_order('pickup', '[]', 'a', '1', gen_random_uuid())"), "permission denied");
});

await check("клиент не может менять цены и выдать себе роль", async () => {
  await as(alice);
  await db.query("update public.menu_item_prices set price_uzs = 1");
  await admin();
  assert.equal(await one("select count(*)::int from public.menu_item_prices where price_uzs = 1"), 0);
  await as(alice);
  await fails(db.query("insert into public.roles values ($1, 'admin')", [alice]), "row-level security");
  await fails(db.query("update public.profiles set telegram_id = 1"), "permission denied");
});

await admin();
const zone = await one("select id from public.restaurant_zones where code = 'main_hall'");
await db.query(
  "insert into public.restaurant_tables (number, zone_id, capacity, map_x, map_y) values (1, $1, 4, 0, 0)",
  [zone],
);
const startsAt = later(48);
const reserve = (start, guests = 2, key = randomUUID()) =>
  one("select public.create_reservation($1, $2, 'Guest', '+998', $3)", [start, guests, key]);

let reservation;
await check("бронь: идемпотентность, двойная бронь и вместимость", async () => {
  await as(alice);
  const key = randomUUID();
  reservation = await reserve(startsAt, 2, key);
  assert.equal(await reserve(startsAt, 2, key), reservation);
  await as(bob);
  await fails(reserve(startsAt), "no_tables_available");
  await fails(reserve(later(72), 9), "no_tables_available");
  await fails(reserve(later(-1)), "time_in_past");
  assert.equal(await one("select count(*)::int from public.reservations"), 0); // чужие не видны
  await fails(db.query("select public.cancel_reservation($1)", [reservation]), "cannot_cancel");
});

await check("неудачный перенос сохраняет прежнюю бронь", async () => {
  await as(bob);
  const other = later(96);
  await reserve(other);
  await as(alice);
  await fails(db.query("select public.reschedule_reservation($1, $2)", [reservation, other]), "no_tables_available");
  assert.equal(new Date(await one("select starts_at from public.reservations where id = $1", [reservation])).toISOString(), startsAt);
  await db.query("select public.cancel_reservation($1)", [reservation]);
});

await admin();
const lamb = await itemId("grilled-lamb-neck-with-whole-roasted-potatoes");
const ribeye = await itemId("ribeye-steak");
const preOrder = (at, portions = 1) =>
  one("select public.create_pre_order($1, $2, $3, 'Guest', '+998', $4)", [lamb, portions, at, randomUUID()]);

await check("предзаказ: не раньше чем за 6 часов, цена из базы", async () => {
  await as(alice);
  await fails(preOrder(later(5.98)), "too_early");
  const id = await preOrder(later(6.02));
  assert.equal(Number(await one("select unit_price_uzs from public.pre_orders where id = $1", [id])), 500_000);
  await fails(db.query("select public.set_pre_order_status($1, 'confirmed')", [id]), "forbidden");
  await as(chef);
  await fails(db.query("select public.set_pre_order_status($1, 'ready')", [id]), "invalid_transition");
  await db.query("select public.set_pre_order_status($1, 'confirmed')", [id]);
});

await check("предзаказ: лимит и закрытие интервала", async () => {
  await admin();
  await db.query("insert into public.preorder_windows (starts_at, ends_at, max_portions) values ($1, $2, 2)", [later(30), later(32)]);
  await db.query("insert into public.preorder_windows (starts_at, ends_at, is_closed) values ($1, $2, true)", [later(40), later(42)]);
  await as(alice);
  await preOrder(later(31), 2);
  await fails(preOrder(later(31)), "interval_full");
  await fails(preOrder(later(41)), "interval_closed");
});

await admin();
const slot = await one(
  "insert into public.delivery_slots (starts_at, ends_at, capacity) values ($1, $2, 1) returning id",
  [later(3), later(4)],
);
const order = (items, type = "delivery") =>
  one("select public.create_order($1, $2::jsonb, 'Guest', '+998', $3, $4, 'Tashkent')", [
    type,
    JSON.stringify(items),
    randomUUID(),
    type === "delivery" ? slot : null,
  ]);

let orderId;
await check("заказ: сумма считается на сервере, лимит слота соблюдается", async () => {
  await as(alice);
  await fails(order([{ item_id: lamb, qty: 1 }], "pickup"), "item_unavailable");
  orderId = await order([{ item_id: ribeye, qty: 2, doneness: "medium", unit_price_uzs: 1 }]);
  assert.equal(Number(await one("select total_uzs from public.orders where id = $1", [orderId])), 590_000);
  await fails(order([{ item_id: ribeye, qty: 1 }]), "slot_unavailable");
});

await check("статусы заказа и освобождение слота", async () => {
  await as(bob);
  assert.equal(await one("select count(*)::int from public.order_items"), 0);
  await fails(db.query("select public.set_order_status($1, 'cancelled')", [orderId]), "forbidden");
  await as(chef);
  await fails(db.query("select public.set_order_status($1, 'delivered')", [orderId]), "invalid_transition");
  await db.query("select public.set_order_status($1, 'cancelled')", [orderId]);
  await admin();
  assert.equal(await one("select booked from public.delivery_slots where id = $1", [slot]), 0);
});

await check("клиент отменяет свой новый заказ, самовывоз без слота", async () => {
  await as(alice);
  const id = await order([{ item_id: ribeye, qty: 1, doneness: null, note: null }], "pickup");
  await db.query("select public.set_order_status($1, 'cancelled')", [id]);
  assert.equal(await one("select status from public.orders where id = $1", [id]), "cancelled");
});

await check("демо-схема зала применяется повторно без дублей", async () => {
  await admin();
  await db.exec(read("demo/floor-plan.sql"));
  await db.exec(read("demo/floor-plan.sql"));
  assert.equal(await one("select count(*)::int from public.restaurant_tables"), 14);
});

await check("персонал ведёт бронь, клиент не может; цены меняет только admin", async () => {
  await as(alice);
  const id = await reserve(later(200));
  await fails(db.query("select public.set_reservation_status($1, 'seated')", [id]), "forbidden");
  await as(chef);
  await db.query("select public.set_reservation_status($1, 'seated')", [id]);
  await fails(db.query("select public.set_reservation_status($1, 'no_show')", [id]), "invalid_transition");
  await fails(db.query("insert into public.menu_item_prices (item_id, price_uzs) values ($1, 1)", [ribeye]), "row-level security");
  await as(boss);
  await db.query("insert into public.menu_item_prices (item_id, price_uzs, status) values ($1, 300000, 'approved')", [ribeye]);
  await db.query("insert into public.delivery_slots (starts_at, ends_at, capacity) values ($1, $2, 3)", [later(8), later(9)]);
});

await check("admin: блюдо, персонал, промокод", async () => {
  await admin();
  const category = await one("select id from public.menu_categories where slug = 'soups'");
  await db.query("update auth.users set email = 'bob@test.local' where id = $1", [bob]);
  await db.query("insert into public.promotions (code, percent, starts_at, ends_at, max_uses) values ('TEST10', 10, $1, $2, 1)", [later(-1), later(24)]);
  const save = (price) =>
    one("select public.admin_save_item(null, 'test-soup', $1, $2::jsonb, $3::jsonb, 300, 'ml', $4)", [
      category, JSON.stringify({ ru: "Суп", uz: "", en: "Test Soup" }), JSON.stringify([{ ru: "вода" }]), price,
    ]);
  await as(chef);
  await fails(save(1000), "forbidden");
  await fails(db.query("select * from public.admin_customers()"), "forbidden");
  await as(boss);
  const soup = await save(40000);
  assert.equal(await one("select name from public.menu_item_translations where item_id = $1 and locale = 'uz'", [soup]), "Test Soup");
  await db.query("select public.admin_set_staff('BOB@test.local', true)");
  assert.equal(await one("select is_staff from public.admin_customers() where user_id = $1", [bob]), true);
  await as(alice);
  const make = (promo) =>
    one("select public.create_order('pickup', $1::jsonb, 'G', '1', $2, p_promo => $3)", [
      JSON.stringify([{ item_id: soup, qty: 1 }]), randomUUID(), promo,
    ]);
  const id = await make("test10");
  assert.equal(Number(await one("select total_uzs from public.orders where id = $1", [id])), 36000);
  await fails(make("TEST10"), "promo_invalid");
  await db.query("select public.set_order_status($1, 'cancelled')", [id]);
  await make("TEST10");
});

console.log(`пройдено проверок: ${passed}`);
await db.close();
