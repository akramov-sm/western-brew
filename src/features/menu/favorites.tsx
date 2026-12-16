"use client";

import { useSyncExternalStore } from "react";
import type { Locale } from "@/i18n/config";

const key = "wb-favorites";
const event = "wb-favorites-change";
const empty: readonly string[] = [];
let previous: string | null = null;
let saved = empty;

export const favoritesLabel = { ru: "Избранное", uz: "Sevimlilar", en: "Favorites" };

const toggleLabels = {
  ru: { add: "Сохранить блюдо", remove: "Убрать из избранного" },
  uz: { add: "Taomni saqlash", remove: "Sevimlilardan olib tashlash" },
  en: { add: "Save dish", remove: "Remove from favorites" },
};

function read() {
  const raw = localStorage.getItem(key);
  if (raw === previous) return saved;
  previous = raw;
  try {
    const data: unknown = JSON.parse(raw ?? "[]");
    saved = Array.isArray(data) ? data.filter((entry): entry is string => typeof entry === "string") : empty;
  } catch {
    saved = empty;
  }
  return saved;
}

function subscribe(listener: () => void) {
  window.addEventListener(event, listener);
  window.addEventListener("storage", listener);
  return () => {
    window.removeEventListener(event, listener);
    window.removeEventListener("storage", listener);
  };
}

export function useFavorites() {
  return useSyncExternalStore(subscribe, read, () => empty);
}

export function FavoriteButton({ slug, name, locale }: { slug: string; name: string; locale: Locale }) {
  const selected = useFavorites().includes(slug);
  const label = toggleLabels[locale];

  function toggle() {
    const current = read();
    const next = current.includes(slug) ? current.filter((entry) => entry !== slug) : [...current, slug];
    localStorage.setItem(key, JSON.stringify(next));
    window.dispatchEvent(new Event(event));
  }

  return (
    <button type="button" aria-label={`${selected ? label.remove : label.add} — ${name}`} aria-pressed={selected}
      onClick={toggle} className="grid size-12 shrink-0 cursor-pointer place-items-center border border-walnut/25 text-walnut hover:bg-cream">
      <svg viewBox="0 0 24 24" className="size-5" fill={selected ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
        <path d="M12 20.5 4.1 12.6a4.7 4.7 0 0 1 6.6-6.6L12 7.4l1.3-1.4a4.7 4.7 0 0 1 6.6 6.6L12 20.5Z" />
      </svg>
    </button>
  );
}
