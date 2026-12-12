"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { slugify } from "@/features/menu/slug";
import { getSupabase } from "@/lib/supabase";
import { field, small } from "./ui";

export type AdminItem = {
  id: string; slug: string; is_available: boolean; category_id: string; portion_value: number | null; portion_unit: string | null;
  menu_item_translations: { locale: string; name: string }[];
  menu_item_prices: { id: number; price_uzs: number; valid_from: string }[];
  menu_item_ingredients: { position: number; name: Record<string, string> }[];
};
type Category = { id: string; name: Record<string, string> };

export const currentPrice = (item: AdminItem) =>
  [...item.menu_item_prices].sort((a, b) => Date.parse(b.valid_from) - Date.parse(a.valid_from) || b.id - a.id)[0]?.price_uzs ?? 0;

const languages = ["ru", "uz", "en"] as const;
const split = (value: FormDataEntryValue | null) => String(value ?? "").split(",").map((part) => part.trim()).filter(Boolean);

async function uploadPhoto(itemId: string, file: File) {
  const types: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
  const extension = types[file.type];
  if (!extension || file.size > 5 * 1024 * 1024) return "Нужен JPG, PNG или WebP не больше 5 МБ.";
  const supabase = getSupabase();
  const path = `${itemId}/${Date.now()}.${extension}`;
  const upload = await supabase.storage.from("menu").upload(path, file, { contentType: file.type });
  if (upload.error) return upload.error.message;
  const removed = await supabase.from("menu_item_images").delete().eq("item_id", itemId);
  const saved = removed.error ? removed : await supabase.from("menu_item_images").insert({ item_id: itemId, path, is_primary: true });
  return saved.error?.message;
}

export function DishForm({ item, onDone }: { item?: AdminItem; onDone: (message: string) => void }) {
  const [categories, setCategories] = useState<Category[]>();
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => getSupabase().from("menu_categories").select("id,name").order("position"), []);
  useEffect(() => {
    void load().then(({ data }) => setCategories((data ?? []) as Category[]));
  }, [load]);

  const nameOf = (locale: string) => item?.menu_item_translations.find((entry) => entry.locale === locale)?.name ?? "";
  const ingredientsOf = (locale: string) =>
    [...(item?.menu_item_ingredients ?? [])].sort((a, b) => a.position - b.position).map((entry) => entry.name[locale] ?? "").join(", ");

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const text = (name: string) => String(form.get(name) ?? "").trim();
    const lists = Object.fromEntries(languages.map((locale) => [locale, split(form.get(`ingredients-${locale}`))]));
    setBusy(true);
    const { data, error } = await getSupabase().rpc("admin_save_item", {
      p_id: item?.id ?? null,
      p_slug: item?.slug ?? slugify(text("name-en")),
      p_category: text("category"),
      p_names: Object.fromEntries(languages.map((locale) => [locale, text(`name-${locale}`)])),
      p_ingredients: (lists.ru ?? []).map((ru, index) => ({ ru, uz: lists.uz?.[index], en: lists.en?.[index] })),
      p_portion: text("portion") ? Number(text("portion")) : null,
      p_unit: text("portion") ? text("unit") : null,
      p_price: Number(text("price")),
    });
    const file = form.get("photo");
    const photoError = !error && file instanceof File && file.size > 0 ? await uploadPhoto(data as string, file) : undefined;
    setBusy(false);
    if (error) setMessage(error.message.includes("duplicate") ? "Блюдо с таким английским названием уже есть." : error.message);
    else onDone(photoError ? `Блюдо сохранено, но фото не загружено: ${photoError}` : "Блюдо сохранено");
  }

  if (!categories) return <p>Загрузка…</p>;

  return (
    <form onSubmit={save} className="my-4 grid gap-3 rounded-lg border border-walnut/30 p-4 sm:grid-cols-3">
      {languages.map((locale) => (
        <label key={locale} className="font-semibold">
          Название ({locale})
          <input name={`name-${locale}`} defaultValue={nameOf(locale)} required={locale === "en"} maxLength={120} className={`${field} block w-full`} />
        </label>
      ))}
      {languages.map((locale) => (
        <label key={locale} className="font-semibold">
          Состав через запятую ({locale})
          <textarea name={`ingredients-${locale}`} defaultValue={ingredientsOf(locale)} required={locale === "ru"} rows={3} className={`${field} block w-full py-2`} />
        </label>
      ))}
      <label className="font-semibold">
        Категория
        <select name="category" defaultValue={item?.category_id} className={`${field} block w-full`}>
          {categories.map((category) => (
            <option key={category.id} value={category.id}>{category.name.ru}</option>
          ))}
        </select>
      </label>
      <label className="font-semibold">
        Порция
        <span className="flex gap-2">
          <input name="portion" type="number" min={1} defaultValue={item?.portion_value ?? ""} className={`${field} w-full`} />
          <select name="unit" defaultValue={item?.portion_unit ?? "g"} aria-label="Единица" className={field}>
            <option value="g">г</option>
            <option value="ml">мл</option>
          </select>
        </span>
      </label>
      <label className="font-semibold">
        Цена, UZS
        <input name="price" type="number" min={0} step={500} required defaultValue={item ? currentPrice(item) : ""} className={`${field} block w-full`} />
      </label>
      <label className="font-semibold sm:col-span-3">
        Фото (заменит текущее)
        <input name="photo" type="file" accept="image/jpeg,image/png,image/webp" className="block py-2" />
      </label>
      <p role="alert" className="font-semibold sm:col-span-3">{message}</p>
      <div className="flex gap-2 sm:col-span-3">
        <button type="submit" disabled={busy} className={small}>Сохранить</button>
        <button type="button" onClick={() => onDone("")} className={small}>Отмена</button>
      </div>
    </form>
  );
}
