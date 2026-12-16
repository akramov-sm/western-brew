// Проверяет источник меню: количество позиций, нумерацию, цены и дубли.
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { slugify } from "../src/features/menu/slug.ts";

const expected = {
  breakfast: 16, starters: 15, salads: 16, "steaks-grill": 16, burgers: 15,
  "main-courses": 15, desserts: 18, coffee: 15, tea: 15, "cold-drinks": 17,
  "signature-drinks": 14, soups: 16,
};

const url = new URL("../data/menu/menu-source.psv", import.meta.url);
const rows = readFileSync(url, "utf8").trim().split("\n").slice(1).map((line) => line.split("|"));
const errors = [];
const seen = new Set();
const counts = {};
const names = new Map();

for (const row of rows) {
  if (row.length !== 6) {
    errors.push(`неверное число полей: ${row.join("|")}`);
    continue;
  }
  const [category, no, name, ingredients, , price] = row;
  counts[category] = (counts[category] ?? 0) + 1;
  if (Number(no) !== counts[category]) errors.push(`нумерация: ${category} ${no}`);
  if (!ingredients) errors.push(`нет состава: ${name}`);
  if (!/^[1-9]\d*000$/.test(price)) errors.push(`цена: ${name} = ${price}`);
  const key = `${category}/${name}`;
  if (seen.has(key)) errors.push(`дубль: ${key}`);
  seen.add(key);
  names.set(name, [...(names.get(name) ?? []), `${category} ${price}`]);
}

const dictionary = new Set(
  readFileSync(new URL("../data/menu/ingredients.psv", import.meta.url), "utf8")
    .trim()
    .split("\n")
    .slice(1)
    .map((line) => line.split("|"))
    .filter((parts) => parts.length === 3 && parts.every(Boolean))
    .map(([ru]) => ru),
);
const untranslated = new Set(
  rows
    .flatMap((row) => (row[3] ?? "").split(", "))
    .map((item) => item.toLowerCase())
    .filter((item) => !dictionary.has(item)),
);
for (const item of untranslated) errors.push(`нет перевода ингредиента: ${item}`);

for (const [category, count] of Object.entries(expected)) {
  if (counts[category] !== count) errors.push(`${category}: ${counts[category] ?? 0} вместо ${count}`);
}

const slugs = new Map();
for (const [category, , name] of rows) {
  if (!name) continue;
  const base = slugify(name);
  slugs.set(slugs.has(base) ? `${base}-${category}` : base, category);
}
const photoIndex = JSON.parse(readFileSync(new URL("../data/menu/concept-photos.json", import.meta.url), "utf8"));
const photos = Object.entries(photoIndex);
const photoPaths = new Set();
const photoHashes = new Set();
for (const [slug, path] of photos) {
  if (!slugs.has(slug)) errors.push(`фото неизвестной позиции: ${slug}`);
  if (typeof path !== "string" || !/^\/images\/(menu|experience)\/[a-z0-9-]+\.webp$/.test(path)) {
    errors.push(`некорректный путь фото: ${slug}`);
    continue;
  }
  if (photoPaths.has(path)) errors.push(`одно фото для нескольких блюд: ${path}`);
  photoPaths.add(path);
  const file = new URL(`../public${path}`, import.meta.url);
  if (!existsSync(file)) {
    errors.push(`фото отсутствует: ${path}`);
    continue;
  }
  const bytes = readFileSync(file);
  const hash = createHash("sha256").update(bytes).digest("hex");
  if (photoHashes.has(hash)) errors.push(`повтор содержимого фото: ${path}`);
  photoHashes.add(hash);
  const header = bytes.subarray(0, 12);
  if (header.toString("ascii", 0, 4) !== "RIFF" || header.toString("ascii", 8, 12) !== "WEBP") {
    errors.push(`фото не в формате WebP: ${path}`);
  }
}

const hidden = JSON.parse(readFileSync(new URL("../data/menu/hidden-public-items.json", import.meta.url), "utf8"));
const hiddenSlugs = new Set(hidden);
if (hiddenSlugs.size !== hidden.length) errors.push("повторы в списке скрытых блюд");
for (const slug of hiddenSlugs) {
  if (!slugs.has(slug)) errors.push(`скрытое блюдо отсутствует в каталоге: ${slug}`);
}
const publicItems = [...slugs].filter(([slug]) => !hiddenSlugs.has(slug));
const publicCategories = new Set(publicItems.map(([, category]) => category));
if (publicItems.length !== 72) errors.push(`витрина: ${publicItems.length} позиций вместо 72`);
if (publicCategories.size !== Object.keys(expected).length) errors.push("на витрине есть пустая категория");
if (hiddenSlugs.has("grilled-lamb-neck-with-whole-roasted-potatoes")) errors.push("фирменное блюдо скрыто");
const publicPhotos = publicItems.filter(([slug]) => photoIndex[slug]).length;
if (publicPhotos !== publicItems.length) errors.push("на витрине есть позиции без локального фото");
console.log(`витрина: ${publicItems.length} позиций, фото ${publicPhotos}, категорий ${publicCategories.size}`);
console.log(`позиций: ${rows.length}, категорий: ${Object.keys(counts).length}`);
console.log(`локальные концептуальные фото: ${photos.length} из ${rows.length}`);
for (const [name, places] of names) {
  if (places.length > 1) console.log(`повтор названия: ${name} -> ${places.join("; ")}`);
}
if (errors.length > 0) {
  console.error(errors.join("\n"));
  process.exit(1);
}
console.log("меню в порядке");
