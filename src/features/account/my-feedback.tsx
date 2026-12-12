"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import type { Locale } from "@/i18n/config";
import { getDictionary } from "@/i18n/get-dictionary";
import { getSupabase } from "@/lib/supabase";
import { buttonClass, inputClass } from "./fields";

type Row = { id: string; rating: number; message: string; reply: string | null };

export function MyFeedback({ locale, userId }: { locale: Locale; userId: string }) {
  const t = getDictionary(locale).feedback;
  const shop = getDictionary(locale).shop;
  const [rows, setRows] = useState<Row[]>([]);
  const [message, setMessage] = useState("");

  const load = useCallback(
    async () => (await getSupabase().from("feedback").select("id,rating,message,reply").eq("user_id", userId).order("created_at", { ascending: false })).data ?? [],
    [userId],
  );
  useEffect(() => {
    void load().then(setRows);
  }, [load]);

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const element = event.currentTarget;
    const form = new FormData(element);
    const { error } = await getSupabase().from("feedback").insert({
      user_id: userId,
      category: form.get("category"),
      rating: Number(form.get("rating")),
      message: String(form.get("message")).trim(),
    });
    setMessage(error ? shop.genericError : t.thanks);
    if (!error) {
      element.reset();
      setRows(await load());
    }
  }

  return (
    <div>
      <h2 className="text-2xl font-bold">{t.title}</h2>
      <form onSubmit={send} className="mt-4 max-w-md space-y-4">
        <label className="block font-semibold">
          {t.about}
          <select name="category" className={inputClass}>
            {Object.entries(t.categories).map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
        </label>
        <label className="block font-semibold">
          {t.rating}
          <select name="rating" className={inputClass}>
            {[5, 4, 3, 2, 1].map((value) => (
              <option key={value} value={value}>{value}</option>
            ))}
          </select>
        </label>
        <label className="block font-semibold">
          {t.message}
          <textarea name="message" required maxLength={2000} rows={3} className={`${inputClass} py-2`} />
        </label>
        <p role="status" className="font-semibold">{message}</p>
        <button type="submit" className={buttonClass}>{t.send}</button>
      </form>
      <ul className="mt-4">
        {rows.map((row) => (
          <li key={row.id} className="border-t border-walnut/20 py-4">
            <p>{"★".repeat(row.rating)} {row.message}</p>
            {row.reply && <p className="mt-1 font-semibold">{t.reply}: {row.reply}</p>}
          </li>
        ))}
      </ul>
    </div>
  );
}
