"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import type { Locale } from "@/i18n/config";
import { formatPrice } from "@/i18n/format";
import { getDictionary } from "@/i18n/get-dictionary";
import { getSupabase } from "@/lib/supabase";
import { formatDateTime, toIso } from "@/lib/time";

type Reservation = { id: string; code: string; status: string; guests: number; starts_at: string; restaurant_tables: { number: number } | null };
type PreOrder = { id: string; code: string; status: string; portions: number; unit_price_uzs: number; requested_serving_at: string };

export function MyBookings({ locale, userId }: { locale: Locale; userId: string }) {
  const t = getDictionary(locale).booking;
  const shop = getDictionary(locale).shop;
  const [data, setData] = useState<{ reservations: Reservation[]; preOrders: PreOrder[] }>();
  const [message, setMessage] = useState("");

  const load = useCallback(async () => {
    const supabase = getSupabase();
    const [reservations, preOrders] = await Promise.all([
      supabase.from("reservations").select("id,code,status,guests,starts_at,restaurant_tables(number)").eq("user_id", userId).order("starts_at", { ascending: false }),
      supabase.from("pre_orders").select("id,code,status,portions,unit_price_uzs,requested_serving_at").eq("user_id", userId).order("requested_serving_at", { ascending: false }),
    ]);
    return { reservations: (reservations.data ?? []) as unknown as Reservation[], preOrders: (preOrders.data ?? []) as PreOrder[] };
  }, [userId]);

  useEffect(() => {
    void load().then(setData);
  }, [load]);

  async function call(name: string, params: Record<string, unknown>) {
    const { error } = await getSupabase().rpc(name, params);
    setMessage(error ? ((t.errors as Record<string, string>)[error.message] ?? shop.genericError) : "");
    setData(await load());
  }

  function move(event: FormEvent<HTMLFormElement>, id: string) {
    event.preventDefault();
    const when = String(new FormData(event.currentTarget).get("when"));
    void call("reschedule_reservation", { p_id: id, p_starts_at: toIso(when) });
  }

  const status = (value: string) => (t.statuses as Record<string, string>)[value] ?? value;

  return (
    <>
      <p role="alert" className="font-semibold text-walnut">{message}</p>
      <div>
        <h2 className="text-2xl font-bold">{t.myReservations}</h2>
        {data?.reservations.length === 0 && <p className="mt-4 text-muted">{t.none}</p>}
        <ul className="mt-4">
          {data?.reservations.map((row) => (
            <li key={row.id} className="border-t border-walnut/20 py-5">
              <p className="font-bold">№ {row.code} · {status(row.status)}</p>
              <p>{formatDateTime(row.starts_at, locale)} · {t.guests}: {row.guests} · {t.table} № {row.restaurant_tables?.number}</p>
              {(row.status === "pending" || row.status === "confirmed") && (
                <div className="mt-3 flex flex-wrap items-center gap-4">
                  <form onSubmit={(event) => move(event, row.id)} className="flex flex-wrap items-center gap-2">
                    <input name="when" type="datetime-local" required aria-label={t.when} className="min-h-11 rounded border border-walnut/30 bg-white px-2" />
                    <button type="submit" className="min-h-11 underline">{t.reschedule}</button>
                  </form>
                  <button type="button" onClick={() => call("cancel_reservation", { p_id: row.id })} className="min-h-11 underline">{t.cancel}</button>
                </div>
              )}
            </li>
          ))}
        </ul>
      </div>
      <div>
        <h2 className="text-2xl font-bold">{t.myPreOrders}</h2>
        {data?.preOrders.length === 0 && <p className="mt-4 text-muted">{t.none}</p>}
        <ul className="mt-4">
          {data?.preOrders.map((row) => (
            <li key={row.id} className="border-t border-walnut/20 py-5">
              <p className="font-bold">№ {row.code} · {status(row.status)}</p>
              <p>{formatDateTime(row.requested_serving_at, locale)} · {t.portions}: {row.portions} · {formatPrice(row.unit_price_uzs * row.portions, locale)}</p>
              {row.status === "pending_confirmation" && (
                <button type="button" onClick={() => call("set_pre_order_status", { p_id: row.id, p_status: "cancelled" })} className="mt-2 min-h-11 underline">{t.cancel}</button>
              )}
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
