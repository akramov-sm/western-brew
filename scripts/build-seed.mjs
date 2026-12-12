// Генерирует supabase/seed.sql из data/menu. Повторный запуск не перезаписывает изменения админа.
import { readFileSync, writeFileSync } from "node:fs";
import { slugify } from "../src/features/menu/slug.ts";

const read = (name) => readFileSync(new URL(`../data/menu/${name}`, import.meta.url), "utf8").trim();
const rows = (name) => read(name).split("\n").slice(1).map((line) => line.split("|"));
const meta = JSON.parse(read("meta.json"));
const text = (value) => `'${String(value).replaceAll("'", "''")}'`;
const json = (value) => `${text(JSON.stringify(value))}::jsonb`;
const dictionary = new Map(rows("ingredients.psv").map(([ru, uz, en]) => [ru, { uz, en }]));
const units = { g: "g", ml: "ml" };

const sql = ["-- Создано командой npm run db:seed. Не редактировать вручную.", "begin;"];

Object.entries(meta.categories).forEach(([slug, name], position) => {
  sql.push(`insert into public.menu_categories (slug, name, position) values (${text(slug)}, ${json(name)}, ${position}) on conflict (slug) do nothing;`);
});

const used = new Set();
for (const [category, no, name, ingredients, size, price] of rows("menu-source.psv")) {
  const base = slugify(name);
  const slug = used.has(base) ? `${base}-${category}` : base;
  used.add(slug);
  const [value, unit] = size ? size.split(" ") : [];
  const item = `(select id from public.menu_items where slug = ${text(slug)})`;

  sql.push(
    `insert into public.menu_items (category_id, slug, position, portion_value, portion_unit, supports_doneness, preorder_only)` +
      ` select id, ${text(slug)}, ${Number(no)}, ${value ?? "null"}, ${unit ? text(units[unit]) : "null"},` +
      ` ${meta.donenessItems.includes(name)}, ${name === meta.preOrderItem} from public.menu_categories where slug = ${text(category)}` +
      ` on conflict (slug) do nothing;`,
  );
  sql.push(
    `insert into public.menu_item_translations (item_id, locale, name) select ${item}, l, ${text(name)} from unnest(array['ru','uz','en']) l on conflict do nothing;`,
  );
  ingredients.split(", ").forEach((ru, position) => {
    const translation = dictionary.get(ru.toLowerCase());
    sql.push(
      `insert into public.menu_item_ingredients (item_id, position, name) values (${item}, ${position}, ${json({ ru, ...translation })}) on conflict do nothing;`,
    );
  });
  sql.push(
    `insert into public.menu_item_prices (item_id, price_uzs) select ${item}, ${Number(price)}` +
      ` where not exists (select 1 from public.menu_item_prices where item_id = ${item});`,
  );
}

const zones = {
  main_hall: { ru: "Главный зал", uz: "Asosiy zal", en: "Main Hall" },
  bar: { ru: "Бар", uz: "Bar", en: "Bar Area" },
  vip: { ru: "VIP-комната", uz: "VIP xona", en: "VIP Room" },
  terrace: { ru: "Терраса", uz: "Terrasa", en: "Terrace" },
};
for (const [code, name] of Object.entries(zones)) {
  sql.push(`insert into public.restaurant_zones (code, name) values (${text(code)}, ${json(name)}) on conflict (code) do nothing;`);
}
for (const [key, value] of [["reservation", { duration_minutes: 120 }], ["pre_order", { minimum_hours: 6, enabled: 1 }]]) {
  sql.push(`insert into public.restaurant_settings (key, value, is_public) values (${text(key)}, ${json(value)}, true) on conflict (key) do nothing;`);
}
sql.push("commit;", "");

writeFileSync(new URL("../supabase/seed.sql", import.meta.url), sql.join("\n"));
console.log(`seed.sql: ${used.size} позиций`);
