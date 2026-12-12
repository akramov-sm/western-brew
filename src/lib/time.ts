import type { Locale } from "@/i18n/config";

/** Значение <input type="datetime-local"> считается временем ресторана (Ташкент, UTC+5). */
export const toIso = (local: string) => new Date(`${local}:00+05:00`).toISOString();

export const toLocalInput = (date: Date) => new Date(date.getTime() + 5 * 3_600_000).toISOString().slice(0, 16);

export const formatDateTime = (value: string, locale: Locale) =>
  new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Tashkent" }).format(new Date(value));
