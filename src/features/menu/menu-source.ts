import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { cache } from "react";
import type { Locale } from "@/i18n/config";
import type { Category, MenuItem } from "./types";

// До PHASE 3 меню читается на сервере из data/menu; затем источником станет база.
const categoryNames: Record<string, Record<Locale, string>> = {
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

// Говяжьи стейки, для которых уместен выбор прожарки.
const donenessItems = new Set([
  "Ribeye Steak",
  "New York Striploin",
  "Filet Mignon",
  "T-Bone Steak",
  "Tomahawk Steak",
  "Beef Tenderloin Steak",
  "Porterhouse Steak",
  "Picanha Steak",
  "Flat Iron Steak",
]);
const preOrderItem = "Grilled Lamb Neck with Whole Roasted Potatoes";

const readRows = (name: string) =>
  readFileSync(join(process.cwd(), "data/menu", name), "utf8")
    .trim()
    .split("\n")
    .slice(1)
    .map((line) => line.split("|"));

const slugify = (value: string) =>
  value
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

export const getCategories = (locale: Locale): Category[] =>
  Object.entries(categoryNames).map(([slug, names]) => ({ slug, name: names[locale] }));

export const getMenu = cache((locale: Locale): MenuItem[] => {
  const translations = new Map(readRows("ingredients.psv").map(([ru = "", uz = "", en = ""]) => [ru, { ru, uz, en }]));
  const used = new Set<string>();

  return readRows("menu-source.psv").map(([category = "", , name = "", ingredients = "", size = "", price = ""]) => {
    const base = slugify(name);
    const slug = used.has(base) ? `${base}-${category}` : base;
    used.add(slug);

    const list = ingredients
      .split(", ")
      .map((item) => (locale === "ru" ? item : (translations.get(item.toLowerCase())?.[locale] ?? item)))
      .join(", ");
    const image = `/images/menu/${slug}.jpg`;

    return {
      slug,
      category,
      name,
      ingredients: list.charAt(0).toUpperCase() + list.slice(1),
      size,
      priceUzs: Number(price),
      image: existsSync(join(process.cwd(), "public", image)) ? image : null,
      isPreOrder: name === preOrderItem,
      hasDoneness: donenessItems.has(name),
    };
  });
});
