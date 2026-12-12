import type { MenuItem } from "./types";

export const priceLimits = [50_000, 100_000, 150_000, 300_000];
export const sortOptions = ["menu", "price-asc", "price-desc"] as const;
export type Sort = (typeof sortOptions)[number];
export type Filters = { q: string; max: number; sort: Sort };

// Регистр, «ё» и разные апострофы узбекского не должны мешать поиску.
const normalize = (value: string) => value.toLowerCase().replaceAll("ё", "е").replace(/['’‘ʻʼ`]/g, "");

export function parseFilters(params: URLSearchParams): Filters {
  const max = Number(params.get("max"));
  const sort = params.get("sort");
  return {
    q: params.get("q") ?? "",
    max: priceLimits.includes(max) ? max : 0,
    sort: sortOptions.find((option) => option === sort) ?? "menu",
  };
}

export function filterMenu(items: MenuItem[], { q, max, sort }: Filters) {
  const needle = normalize(q.trim());
  const found = items.filter(
    (item) => (!max || item.priceUzs <= max) && normalize(`${item.name} ${item.ingredients}`).includes(needle),
  );
  if (sort === "menu") return found;
  const direction = sort === "price-asc" ? 1 : -1;
  return found.toSorted((a, b) => (a.priceUzs - b.priceUzs) * direction);
}
