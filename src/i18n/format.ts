import type { Locale } from "./config";

const tags: Record<Locale, string> = { ru: "ru-RU", uz: "uz-UZ", en: "en-US" };

export const formatPrice = (sum: number, locale: Locale) =>
  `${new Intl.NumberFormat(tags[locale], { maximumFractionDigits: 0 }).format(sum)} UZS`;

const kilogramLabels = { ru: "за кг", uz: "/ kg", en: "per kg" };

export const isSoldByKilogram = (slug: string) => slug === "grilled-lamb-neck-with-whole-roasted-potatoes";

export function formatMenuPrice(sum: number, locale: Locale, slug: string) {
  const price = formatPrice(sum, locale);
  return isSoldByKilogram(slug) ? `${price} ${kilogramLabels[locale]}` : price;
}
