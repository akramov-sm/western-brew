import type { Locale } from "./config";
import { en } from "./en";
import { ru, type Dictionary } from "./ru";
import { uz } from "./uz";

const dictionaries: Record<Locale, Dictionary> = { ru, uz, en };

export const getDictionary = (locale: Locale) => dictionaries[locale];
