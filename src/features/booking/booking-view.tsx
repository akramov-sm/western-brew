"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { AuthForm } from "@/features/account/auth-form";
import { buttonClass, inputClass } from "@/features/account/fields";
import { useSession } from "@/features/account/use-session";
import type { Locale } from "@/i18n/config";
import { getDictionary } from "@/i18n/get-dictionary";
import { getSupabase, isShopEnabled } from "@/lib/supabase";
import { toIso, toLocalInput } from "@/lib/time";
import { ContactFields } from "./contact-fields";
import { useSubmit } from "./use-submit";

type Table = { id: string; number: number; is_window: boolean; min_guests: number; capacity: number; map_x: number; map_y: number };
type Zone = { code: string; name: Record<Locale, string>; restaurant_tables: Table[] };
const floorLabels = {
  ru: { available: "Свободен", selected: "Выбран", unavailable: "Недоступен" },
  uz: { available: "Bo‘sh", selected: "Tanlangan", unavailable: "Mavjud emas" },
  en: { available: "Available", selected: "Selected", unavailable: "Unavailable" },
};

type Plan = { zones: Zone[]; demo: boolean; minutes: number };

export function BookingView({ locale }: { locale: Locale }) {
  const t = getDictionary(locale).booking;
  const shop = getDictionary(locale).shop;
  const session = useSession();
  const [plan, setPlan] = useState<Plan>();
  const [start, setStart] = useState("");
  const [guests, setGuests] = useState(2);
  const [tableId, setTableId] = useState<string>();
  const [busyIds, setBusyIds] = useState<string[]>([]);
  const { busy, message, code, submit } = useSubmit(locale, "reservations");

  useEffect(() => {
    if (!isShopEnabled) return;
    const supabase = getSupabase();
    void Promise.all([
      supabase.from("restaurant_zones").select("code,name,restaurant_tables(id,number,is_window,min_guests,capacity,map_x,map_y)"),
      supabase.from("restaurant_settings").select("key,value").in("key", ["floor_plan", "reservation"]),
    ]).then(([zones, settings]) => {
      const value = (key: string) => settings.data?.find((row) => row.key === key)?.value;
      setPlan({
        zones: (zones.data ?? []) as unknown as Zone[],
        demo: Boolean(value("floor_plan")?.demo),
        minutes: value("reservation")?.duration_minutes ?? 120,
      });
    });
  }, []);

  useEffect(() => {
    if (!start || !plan) return;
    const from = toIso(start);
    const to = new Date(Date.parse(from) + plan.minutes * 60_000).toISOString();
    let stale = false;
    void getSupabase()
      .rpc("get_busy_tables", { p_starts: from, p_ends: to })
      .then(({ data }) => {
        if (!stale) setBusyIds((data ?? []) as string[]);
      });
    return () => {
      stale = true;
    };
  }, [start, plan, code]);

  if (!isShopEnabled) return <p>{shop.unavailable}</p>;
  if (!plan) return <p>{shop.loading}</p>;
  if (code) {
    return (
      <p role="status" className="text-lg font-semibold">
        {t.booked} № {code}. <Link href={`/${locale}/account`} className="underline">{shop.account}</Link>
      </p>
    );
  }

  const isFree = (table: Table) => !busyIds.includes(table.id) && guests >= table.min_guests && guests <= table.capacity;
  const tables = plan.zones.flatMap((zone) => zone.restaurant_tables);
  const selected = tables.find((table) => table.id === tableId && isFree(table));

  function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    void submit("create_reservation", {
      p_starts_at: toIso(start),
      p_guests: guests,
      p_name: form.get("name"),
      p_phone: form.get("phone"),
      p_comment: form.get("comment") || null,
      p_table: selected?.id ?? null,
    });
  }

  return (
    <div className="grid gap-12 lg:grid-cols-[3fr_2fr]">
      <div>
        {plan.demo && <p className="mb-6 border border-black bg-neutral-100 p-4 font-semibold text-black">{t.demo}</p>}
        <div className="grid gap-4 sm:grid-cols-[2fr_1fr]">
          <label className="font-semibold">
            {t.when}
            <input type="datetime-local" value={start} min={toLocalInput(new Date())} onChange={(event) => setStart(event.target.value)} required form="booking" className={inputClass} />
          </label>
          <label className="font-semibold">
            {t.guests}
            <input type="number" min={1} max={20} value={guests} onChange={(event) => setGuests(Number(event.target.value))} className={inputClass} />
          </label>
        </div>
        <p className="mt-3 text-sm text-muted">{t.hint}</p>
        <div className="mt-6 space-y-5 text-black">
          <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm" aria-label={t.table}>
            <li className="flex items-center gap-2"><span aria-hidden="true" className="size-4 border border-black bg-white" />{floorLabels[locale].available}</li>
            <li className="flex items-center gap-2"><span aria-hidden="true" className="size-4 border border-black bg-black" />{floorLabels[locale].selected}</li>
            <li className="flex items-center gap-2"><span aria-hidden="true" className="size-4 border border-dashed border-neutral-700 bg-neutral-200" />{floorLabels[locale].unavailable}</li>
          </ul>
          {plan.zones.map((zone) => (
            <fieldset key={zone.code} className="min-w-0 border border-black bg-white p-3 sm:p-5">
              <legend className="px-2 font-extrabold">{zone.name[locale]}</legend>
              <div className="grid grid-cols-[repeat(3,minmax(0,1fr))] gap-2 sm:gap-3">
                {zone.restaurant_tables.map((table) => (
                  <button
                    key={table.id}
                    type="button"
                    disabled={!isFree(table)}
                    aria-pressed={selected?.id === table.id}
                    onClick={() => setTableId(selected?.id === table.id ? undefined : table.id)}
                    style={{ gridColumn: table.map_x + 1, gridRow: table.map_y + 1 }}
                    className="min-h-20 border border-black bg-white px-1 py-2 text-xs text-black aria-pressed:bg-black aria-pressed:text-white enabled:hover:outline-2 disabled:border-dashed disabled:border-neutral-700 disabled:bg-neutral-200 disabled:text-neutral-700 sm:text-sm"
                  >
                    <span className="block font-extrabold">№ {table.number}</span>
                    {table.is_window && <span className="block">{t.window}</span>}
                    <span className="block">{busyIds.includes(table.id) ? t.busy : `${table.min_guests}–${table.capacity}`}</span>
                  </button>
                ))}
              </div>
            </fieldset>
          ))}
        </div>
      </div>
      <div className="self-start space-y-4 border border-walnut/20 bg-ivory p-5 sm:p-7">
        <p className="font-bold">{selected ? `${t.table} № ${selected.number}` : t.auto}</p>
        {session ? (
          <form id="booking" onSubmit={send} className="space-y-4">
            <ContactFields locale={locale} />
            <p role="alert" className="font-semibold text-walnut">{message}</p>
            <button type="submit" disabled={busy || !start} className={buttonClass}>{t.book}</button>
          </form>
        ) : session === null ? (
          <AuthForm locale={locale} />
        ) : (
          <p>{shop.loading}</p>
        )}
      </div>
    </div>
  );
}
