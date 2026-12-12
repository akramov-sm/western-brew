import type { Locale } from "@/i18n/config";

export type MenuItem = {
  id: string;
  slug: string;
  category: string;
  name: string;
  ingredients: string;
  size: string;
  priceUzs: number;
  image: string | null;
  isPreOrder: boolean;
  hasDoneness: boolean;
};

export type Category = { slug: string; name: string };

export const donenessLevels = ["Rare", "Medium Rare", "Medium", "Medium Well", "Well Done"];

type Localized = Record<Locale, string>;

/** Меню на всех языках, как оно приходит из базы или файла. */
export type Catalog = {
  categories: { slug: string; name: Localized }[];
  items: (Omit<MenuItem, "name" | "ingredients" | "image"> & {
    name: Localized;
    ingredients: { ru: string; uz?: string; en?: string }[];
    photo?: string | null;
  })[];
};
