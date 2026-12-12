import type { Locale } from "./config";

const tags: Record<Locale, string> = { ru: "ru-RU", uz: "uz-UZ", en: "en-US" };

export const formatPrice = (sum: number, locale: Locale) =>
  `${new Intl.NumberFormat(tags[locale], { maximumFractionDigits: 0 }).format(sum)} UZS`;
