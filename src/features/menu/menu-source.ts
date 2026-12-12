import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { cache } from "react";
import type { Locale } from "@/i18n/config";
import meta from "../../../data/menu/meta.json";
import { slugify } from "./slug";
import type { Category, MenuItem } from "./types";

// До PHASE 3 меню читается на сервере из data/menu; затем источником станет база.
const categoryNames: Record<string, Record<Locale, string>> = meta.categories;
const donenessItems = new Set(meta.donenessItems);

const readRows = (name: string) =>
  readFileSync(join(process.cwd(), "data/menu", name), "utf8")
    .trim()
    .split("\n")
    .slice(1)
    .map((line) => line.split("|"));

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
      isPreOrder: name === meta.preOrderItem,
      hasDoneness: donenessItems.has(name),
    };
  });
});
