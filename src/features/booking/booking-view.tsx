"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { AuthForm } from "@/features/account/auth-form";
import { buttonClass, inputClass } from "@/features/account/fields";
import { experiencePhoto } from "@/features/experience/spaces";
import { useSession } from "@/features/account/use-session";
import type { Locale } from "@/i18n/config";
import { getDictionary } from "@/i18n/get-dictionary";
import { getSupabase, isShopEnabled } from "@/lib/supabase";
import { toIso, toLocalInput } from "@/lib/time";
import { ContactFields } from "./contact-fields";
import { useSubmit } from "./use-submit";

type Table = { id: string; number: number; is_window: boolean; min_guests: number; capacity: number; map_x: number; map_y: number };
type Zone = { code: string; name: Record<Locale, string>; restaurant_tables: Table[] };
const zonePhotos: Record<string, Parameters<typeof experiencePhoto>[0]> = {
  main_hall: "dining-hall", bar: "bar", vip: "private", terrace: "terrace",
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
        {plan.demo && <p className="mb-6 rounded border border-brass bg-cream p-4 font-semibold">{t.demo}</p>}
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
        {plan.zones.map((zone) => {
          const photoId = zonePhotos[zone.code];
          const photo = photoId ? experiencePhoto(photoId, locale) : null;
          return (
            <fieldset key={zone.code} className="mt-6 min-w-0 border border-walnut/20 bg-ivory p-3 sm:p-4">
              <legend className="px-2 font-bold">{zone.name[locale]}</legend>
              {photo && (
                <div className="relative mb-4 aspect-[2.6/1] overflow-hidden">
                  <Image src={photo.src} alt="" fill sizes="(max-width: 1023px) 92vw, 640px" className="object-cover" />
                </div>
              )}
              <div className="grid grid-cols-3 gap-2 sm:gap-3">
                {zone.restaurant_tables.map((table) => (
                  <button
                    key={table.id}
                    type="button"
                    disabled={!isFree(table)}
                    aria-pressed={selected?.id === table.id}
                    onClick={() => setTableId(selected?.id === table.id ? undefined : table.id)}
                    style={{ gridColumn: table.map_x + 1, gridRow: table.map_y + 1 }}
                    className="min-h-16 rounded-lg border border-walnut/40 p-2 text-sm aria-pressed:bg-espresso aria-pressed:text-cream disabled:border-dashed disabled:opacity-35"
                  >
                    <span className="block font-bold">№ {table.number}{table.is_window && ` · ${t.window}`}</span>
                    {busyIds.includes(table.id) ? t.busy : `${table.min_guests}–${table.capacity}`}
                  </button>
                ))}
              </div>
            </fieldset>
          );
        })}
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
