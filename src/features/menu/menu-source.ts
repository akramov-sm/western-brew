import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Locale } from "@/i18n/config";

// До PHASE 3 меню читается на сервере из data/menu; затем источником станет база.
export type MenuRow = { category: string; name: string; priceUzs: number };

export function readMenu(): MenuRow[] {
  const file = readFileSync(join(process.cwd(), "data/menu/menu-source.psv"), "utf8");
  return file
    .trim()
    .split("\n")
    .slice(1)
    .map((line) => {
      const [category = "", , name = "", , , price = ""] = line.split("|");
      return { category, name, priceUzs: Number(price) };
    });
}

export const categoryNames: Record<string, Record<Locale, string>> = {
  breakfast: { ru: "Завтраки", uz: "Nonushta", en: "Breakfast" },
  starters: { ru: "Закуски", uz: "Gazaklar", en: "Starters" },
  salads: { ru: "Салаты", uz: "Salatlar", en: "Salads" },
  "steaks-grill": { ru: "Стейки и гриль", uz: "Steyk va gril", en: "Steaks & Grill" },
  burgers: { ru: "Бургеры", uz: "Burgerlar", en: "Burgers" },
  "main-courses": { ru: "Горячие блюда", uz: "Asosiy taomlar", en: "Main Courses" },
  soups: { ru: "Супы", uz: "Shoʻrvalar", en: "Soups" },
  desserts: { ru: "Десерты", uz: "Shirinliklar", en: "Desserts" },
  coffee: { ru: "Кофе", uz: "Qahva", en: "Coffee" },
  tea: { ru: "Чай", uz: "Choy", en: "Tea" },
  "cold-drinks": { ru: "Холодные напитки", uz: "Sovuq ichimliklar", en: "Cold Drinks" },
  "signature-drinks": { ru: "Фирменные напитки", uz: "Firmaviy ichimliklar", en: "Signature Drinks" },
};
