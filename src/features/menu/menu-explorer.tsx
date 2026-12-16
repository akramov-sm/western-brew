"use client";

import { useSearchParams } from "next/navigation";
import { containerClass } from "@/components/ui/section";
import type { Locale } from "@/i18n/config";
import { formatPrice } from "@/i18n/format";
import type { Dictionary } from "@/i18n/ru";
import { CategoryNav } from "./category-nav";
import { DishCard } from "./dish-card";
import { favoritesLabel, useFavorites } from "./favorites";
import { filterMenu, parseFilters, priceLimits, sortOptions } from "./filter";
import type { Category, MenuItem } from "./types";

export type ExplorerProps = {
  items: MenuItem[];
  categories: Category[];
  locale: Locale;
  t: Pick<Dictionary, "menuPage" | "dish" | "signature">;
};

const field = "min-h-12 w-full border border-walnut/30 bg-ivory px-3";

export function MenuExplorer(props: ExplorerProps) {
  const params = useSearchParams();
  return <MenuView {...props} query={params.toString()} />;
}

export function MenuView({ items, categories, locale, t, query }: ExplorerProps & { query: string }) {
  const params = new URLSearchParams(query);
  const filters = parseFilters(params);
  const favoritesOnly = params.get("saved") === "1";
  const favorites = new Set(useFavorites());
  const found = filterMenu(favoritesOnly ? items.filter((item) => favorites.has(item.slug)) : items, filters);
  const groups = categories
    .map((category) => ({ ...category, items: found.filter((item) => item.category === category.slug) }))
    .filter((group) => group.items.length > 0);

  const update = (name: string, value: string) => {
    const next = new URLSearchParams(query);
    if (value) next.set(name, value);
    else next.delete(name);
    const search = next.toString();
    window.history.replaceState(null, "", search ? `?${search}` : window.location.pathname);
  };

  return (
    <>
      <form
        role="search"
        onSubmit={(event) => event.preventDefault()}
        className={`${containerClass} grid gap-4 border-b border-walnut/15 py-8 sm:grid-cols-[2fr_1fr_1fr]`}
      >
        <label className="text-sm font-semibold">
          {t.menuPage.search}
          <input type="search" value={filters.q} onChange={(event) => update("q", event.target.value)} className={`mt-1 ${field}`} />
        </label>
        <label className="text-sm font-semibold">
          {t.menuPage.maxPrice}
          <select value={filters.max || ""} onChange={(event) => update("max", event.target.value)} className={`mt-1 ${field}`}>
            <option value="">{t.menuPage.anyPrice}</option>
            {priceLimits.map((limit) => (
              <option key={limit} value={limit}>
                {formatPrice(limit, locale)}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm font-semibold">
          {t.menuPage.sort}
          <select value={filters.sort} onChange={(event) => update("sort", event.target.value)} className={`mt-1 ${field}`}>
            {sortOptions.map((option) => (
              <option key={option} value={option === "menu" ? "" : option}>
                {t.menuPage.sortOptions[option]}
              </option>
            ))}
          </select>
        </label>
      </form>
      <div className={`${containerClass} flex flex-wrap items-center justify-between gap-4 py-4`}>
        <p role="status" className="text-sm text-muted">{t.menuPage.found}: {found.length}</p>
        <button type="button" aria-pressed={favoritesOnly} onClick={() => update("saved", favoritesOnly ? "" : "1")}
          className="min-h-11 border border-walnut/25 px-4 text-sm font-bold aria-pressed:bg-espresso aria-pressed:text-cream">
          {favoritesLabel[locale]}
        </button>
      </div>

      {groups.length > 0 ? (
        <>
          <CategoryNav categories={groups} label={t.menuPage.categories} />
          <div className={`${containerClass} pb-24`}>
            {groups.map((group) => (
              <section key={group.slug} id={group.slug} aria-labelledby={`${group.slug}-title`} className="menu-group pt-14">
                <h2 id={`${group.slug}-title`} className="experience-heading border-b border-walnut/20 pb-4">
                  {group.name}
                </h2>
                <ul className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  {group.items.map((item) => (
                    <li key={item.slug}>
                      <DishCard item={item} locale={locale} preOrderLabel={t.signature.badge} />
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        </>
      ) : (
        <div className={`${containerClass} pb-32 pt-10`}>
          <p className="text-lg font-semibold">{t.menuPage.empty}</p>
          <button type="button" onClick={() => window.history.replaceState(null, "", window.location.pathname)} className="mt-4 min-h-11 rounded bg-walnut px-6 font-bold text-ivory">
            {t.menuPage.reset}
          </button>
        </div>
      )}
    </>
  );
}
