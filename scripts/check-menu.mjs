// Проверяет источник меню: количество позиций, нумерацию, цены и дубли.
import { readFileSync } from "node:fs";

const expected = {
  breakfast: 16, starters: 15, salads: 16, "steaks-grill": 16, burgers: 16,
  "main-courses": 16, desserts: 19, coffee: 15, tea: 16, "cold-drinks": 18,
  "signature-drinks": 15, soups: 16,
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

console.log(`позиций: ${rows.length}, категорий: ${Object.keys(counts).length}`);
for (const [name, places] of names) {
  if (places.length > 1) console.log(`повтор названия: ${name} -> ${places.join("; ")}`);
}
if (errors.length > 0) {
  console.error(errors.join("\n"));
  process.exit(1);
}
console.log("меню в порядке");
