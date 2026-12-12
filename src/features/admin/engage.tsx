"use client";

import { useState, type FormEvent } from "react";
import { formatPrice } from "@/i18n/format";
import { getSupabase } from "@/lib/supabase";
import { formatDateTime, toIso } from "@/lib/time";
import { field, Panel, small } from "./ui";
import { useRows } from "./use-rows";

type Feedback = { id: string; category: string; rating: number; message: string; reply: string | null; status: string; created_at: string };
type Promo = { id: string; code: string; percent: number | null; amount_uzs: number | null; ends_at: string; max_uses: number | null; used: number };

const loadFeedback = () => getSupabase().from("feedback").select("*").order("created_at", { ascending: false }).limit(100);
const loadPromos = () => getSupabase().from("promotions").select("*").order("ends_at", { ascending: false });

export function FeedbackAdmin() {
  const { rows, run, ...panel } = useRows<Feedback>(loadFeedback);

  function answer(event: FormEvent<HTMLFormElement>, id: string) {
    event.preventDefault();
    const reply = String(new FormData(event.currentTarget).get("reply")).trim();
    void run(getSupabase().from("feedback").update({ reply, status: "resolved" }).eq("id", id));
  }

  return (
    <Panel rows={rows} {...panel}>
      <ul>
        {rows?.map((row) => (
          <li key={row.id} className="border-t border-walnut/20 py-4">
            <p className="font-bold">{"★".repeat(row.rating)} · {row.category} · {row.status === "resolved" ? "отвечен" : "новый"}</p>
            <p>{row.message}</p>
            <p className="text-sm text-muted">{formatDateTime(row.created_at, "ru")}</p>
            <form onSubmit={(event) => answer(event, row.id)} className="mt-2 flex flex-wrap gap-2">
              <input name="reply" defaultValue={row.reply ?? ""} required maxLength={1000} aria-label="Ответ" placeholder="Ответ гостю" className={`${field} w-full max-w-md`} />
              <button type="submit" className={small}>Ответить</button>
            </form>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

export function Promos() {
  const { rows, run, ...panel } = useRows<Promo>(loadPromos);
  const [openedAt] = useState(() => Date.now());

  function add(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    void run(getSupabase().from("promotions").insert({
      code: String(form.get("code")).trim().toUpperCase(),
      percent: Number(form.get("percent")),
      starts_at: new Date().toISOString(),
      ends_at: toIso(String(form.get("ends"))),
      max_uses: form.get("max") ? Number(form.get("max")) : null,
    }));
  }

  return (
    <Panel rows={rows} {...panel}>
      <form onSubmit={add} className="my-4 flex flex-wrap items-end gap-3">
        <label className="font-semibold">Код<input name="code" required maxLength={30} className={`${field} block`} /></label>
        <label className="font-semibold">Скидка, %<input name="percent" type="number" min={1} max={100} required className={`${field} block w-24`} /></label>
        <label className="font-semibold">Действует до<input name="ends" type="datetime-local" required className={`${field} block`} /></label>
        <label className="font-semibold">Лимит раз<input name="max" type="number" min={1} className={`${field} block w-24`} /></label>
        <button type="submit" className={small}>Создать</button>
      </form>
      <ul>
        {rows?.map((row) => (
          <li key={row.id} className="flex flex-wrap items-center justify-between gap-3 border-t border-walnut/20 py-3">
            <span>
              <b>{row.code}</b> · {row.percent ? `${row.percent}%` : formatPrice(Number(row.amount_uzs), "ru")} · до {formatDateTime(row.ends_at, "ru")} · использован {row.used}{row.max_uses && ` из ${row.max_uses}`}
            </span>
            {Date.parse(row.ends_at) > openedAt && (
              <button type="button" className={small} onClick={() => run(getSupabase().from("promotions").update({ ends_at: new Date().toISOString() }).eq("id", row.id))}>Завершить</button>
            )}
          </li>
        ))}
      </ul>
    </Panel>
  );
}
