import type { Locale } from "@/i18n/config";
import type { Catalog } from "./types";

const REVALIDATE_SECONDS = 60;

type Names = Record<Locale, string>;
type CategoryRow = { slug: string; name: Names };
type ItemRow = {
  id: string;
  slug: string;
  portion_value: number | null;
  portion_unit: string | null;
  supports_doneness: boolean;
  preorder_only: boolean;
  menu_categories: { slug: string; position: number };
  menu_item_translations: { locale: Locale; name: string }[];
  menu_item_ingredients: { position: number; name: { ru: string; uz?: string; en?: string } }[];
  menu_item_prices: { id: number; price_uzs: number; valid_from: string }[];
  menu_item_images: { path: string; is_primary: boolean }[];
};

const itemColumns = [
  "id,slug,portion_value,portion_unit,supports_doneness,preorder_only",
  "menu_categories!inner(slug,position)",
  "menu_item_translations(locale,name)",
  "menu_item_ingredients(position,name)",
  "menu_item_prices(id,price_uzs,valid_from)",
  "menu_item_images(path,is_primary)",
].join(",");

/** Возвращает null, если Supabase не настроен. */
export async function loadDatabaseCatalog(): Promise<Catalog | null> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return null;

  const select = async <Row>(query: string): Promise<Row[]> => {
    const response = await fetch(`${url}/rest/v1/${query}`, {
      headers: { apikey: key },
      next: { revalidate: REVALIDATE_SECONDS },
    });
    if (!response.ok) throw new Error(`Supabase ${response.status}: ${await response.text()}`);
    return response.json();
  };

  const [categories, rows] = await Promise.all([
    select<CategoryRow>("menu_categories?select=slug,name&order=position"),
    select<ItemRow>(`menu_items?select=${itemColumns}&is_available=is.true&order=position,slug`),
  ]);

  const items = rows
    .sort((a, b) => a.menu_categories.position - b.menu_categories.position)
    .flatMap((row) => {
      const price = row.menu_item_prices.sort(
        (a, b) => Date.parse(b.valid_from) - Date.parse(a.valid_from) || b.id - a.id,
      )[0];
      if (!price) return []; // позиция без цены не показывается

      const names = new Map(row.menu_item_translations.map((entry) => [entry.locale, entry.name]));
      const fallback = names.get("en") ?? row.slug;

      const photo = row.menu_item_images.find((image) => image.is_primary);

      return {
        id: row.id,
        slug: row.slug,
        category: row.menu_categories.slug,
        name: { ru: names.get("ru") ?? fallback, uz: names.get("uz") ?? fallback, en: fallback },
        ingredients: row.menu_item_ingredients.sort((a, b) => a.position - b.position).map((entry) => entry.name),
        size: row.portion_value ? `${row.portion_value} ${row.portion_unit}` : "",
        priceUzs: price.price_uzs,
        isPreOrder: row.preorder_only,
        hasDoneness: row.supports_doneness,
        photo: photo ? `${url}/storage/v1/object/public/menu/${photo.path}` : null,
      };
    });

  return { categories, items };
}
