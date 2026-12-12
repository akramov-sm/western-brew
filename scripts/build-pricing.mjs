// Генерирует PRICING_RESEARCH.md из источника меню. Данные об аналогах не выдумываются.
import { readFileSync, writeFileSync } from "node:fs";

const source = new URL("../data/menu/menu-source.psv", import.meta.url);
const target = new URL("../PRICING_RESEARCH.md", import.meta.url);
const rows = readFileSync(source, "utf8").trim().split("\n").slice(1).map((line) => line.split("|"));

const lines = [
  "# Исследование цен",
  "",
  "**Исследование рынка Ташкента ещё не проводилось.** Все цены взяты из Master Prompt, статус `preliminary`.",
  "Колонки аналогов, источников и обоснования заполняются только реальными данными со ссылками.",
  "Перед запуском цены проверяются по себестоимости и рынку. Файл создаётся командой `npm run pricing`;",
  "после начала исследования не перегенерировать, а дополнять.",
];
let current = "";
for (const [category, no, name, , size, price] of rows) {
  if (category !== current) {
    current = category;
    lines.push("", `## ${category}`, "",
      "| № | Позиция | Вес / объём | Цена, UZS | Аналоги (вес, состав) | Источники | Обоснование | Статус |",
      "|---|---|---|---:|---|---|---|---|");
  }
  lines.push(`| ${no} | ${name} | ${size || "—"} | ${price} | — | — | — | preliminary |`);
}
writeFileSync(target, `${lines.join("\n")}\n`);
console.log(`PRICING_RESEARCH.md: ${rows.length} позиций`);
