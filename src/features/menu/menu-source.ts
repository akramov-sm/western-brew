import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { cache } from "react";
import type { Locale } from "@/i18n/config";
import conceptPhotos from "../../../data/menu/concept-photos.json";
import meta from "../../../data/menu/meta.json";
import { loadDatabaseCatalog } from "./menu-database";
import { isHiddenPublicMenuItem } from "./public-selection";
import { slugify } from "./slug";
import type { Catalog, Category, MenuItem } from "./types";

const readRows = (name: string) =>
  readFileSync(join(process.cwd(), "data/menu", name), "utf8")
    .trim()
    .split("\n")
    .slice(1)
    .map((line) => line.split("|"));

// Меню из data/menu: только для сборки без настроенного Supabase.
function loadFileCatalog(): Catalog {
  const translations = new Map(readRows("ingredients.psv").map(([ru = "", uz = "", en = ""]) => [ru, { uz, en }]));
  const donenessItems = new Set(meta.donenessItems);
  const used = new Set<string>();

  const items = readRows("menu-source.psv").map(
    ([category = "", , name = "", ingredients = "", size = "", price = ""]) => {
      const base = slugify(name);
      const slug = used.has(base) ? `${base}-${category}` : base;
      used.add(slug);

      return {
        id: slug,
        slug,
        category,
        name: { ru: name, uz: name, en: name },
        ingredients: ingredients.split(", ").map((ru) => ({ ru, ...translations.get(ru.toLowerCase()) })),
        size,
        priceUzs: Number(price),
        isPreOrder: name === meta.preOrderItem,
        hasDoneness: donenessItems.has(name),
      };
    },
  );

  return { categories: Object.entries(meta.categories).map(([slug, name]) => ({ slug, name })), items };
}

// Если Supabase настроен, но недоступен, ошибка не скрывается файлом со старыми ценами.
const getCatalog = cache(async () => (await loadDatabaseCatalog()) ?? loadFileCatalog());

export const getCategories = async (locale: Locale): Promise<Category[]> =>
  (await getCatalog()).categories.map(({ slug, name }) => ({ slug, name: name[locale] }));

export const getAllMenu = cache(async (locale: Locale): Promise<MenuItem[]> => {
  const { items } = await getCatalog();

  return items.map(({ photo, ...item }) => {
    const list = item.ingredients.map((ingredient) => ingredient[locale] || ingredient.ru).join(", ");
    const conceptPhoto = (conceptPhotos as Record<string, string>)[item.slug];
    const localPhotos = [
      `/images/menu/${item.slug}.webp`,
      `/images/menu/${item.slug}.jpg`,
    ];
    const localPhoto = conceptPhoto ?? localPhotos.find((image) => existsSync(join(process.cwd(), "public", image)));

    return {
      ...item,
      name: item.name[locale],
      ingredients: list.charAt(0).toUpperCase() + list.slice(1),
      image: photo ?? localPhoto ?? null,
    };
  });
});

// Отбор витрины независим от каталога, старых корзин и данных админки.
export const getMenu = cache(async (locale: Locale): Promise<MenuItem[]> =>
  (await getAllMenu(locale)).filter(({ slug, image }) => image !== null && !isHiddenPublicMenuItem(slug)),
);
