import { useSyncExternalStore } from "react";

// Корзина хранится в браузере; цены и сумму заказа считает только база.
export type CartLine = { slug: string; qty: number; doneness?: string };

const STORAGE_KEY = "wb-cart";
const EVENT = "wb-cart-change";
const empty: CartLine[] = [];
let cachedRaw: string | null = null;
let cachedLines = empty;

function read(): CartLine[] {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    try {
      const value: unknown = JSON.parse(raw ?? "[]");
      cachedLines = Array.isArray(value) ? (value as CartLine[]) : empty;
    } catch {
      cachedLines = empty;
    }
  }
  return cachedLines;
}

function write(lines: CartLine[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(lines));
  window.dispatchEvent(new Event(EVENT));
}

function subscribe(onChange: () => void) {
  window.addEventListener(EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

export const lineKey = (line: CartLine) => `${line.slug}:${line.doneness ?? ""}`;

export function setQuantity(line: CartLine, qty: number) {
  const lines = read();
  const key = lineKey(line);
  const next = { ...line, qty: Math.min(qty, 50) };
  if (qty < 1) write(lines.filter((entry) => lineKey(entry) !== key));
  else if (lines.some((entry) => lineKey(entry) === key)) write(lines.map((entry) => (lineKey(entry) === key ? next : entry)));
  else if (lines.length < 50) write([...lines, next]);
}

export function addToCart(slug: string, doneness?: string) {
  const line = { slug, doneness, qty: 1 };
  const current = read().find((entry) => lineKey(entry) === lineKey(line));
  setQuantity(line, (current?.qty ?? 0) + 1);
}

export const clearCart = () => write([]);

export const useCart = () => useSyncExternalStore(subscribe, read, () => empty);
