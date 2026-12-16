"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { AuthForm } from "@/features/account/auth-form";
import { buttonClass, inputClass } from "@/features/account/fields";
import { useSession } from "@/features/account/use-session";
import type { MenuItem } from "@/features/menu/types";
import type { Locale } from "@/i18n/config";
import { formatPrice } from "@/i18n/format";
import { getDictionary } from "@/i18n/get-dictionary";
import { getSupabase, isShopEnabled } from "@/lib/supabase";
import { clearCart, lineKey, setQuantity, useCart, type CartLine } from "./store";

export type CartItem = Pick<MenuItem, "id" | "slug" | "name" | "priceUzs">;
type Slot = { id: string; starts_at: string; ends_at: string; capacity: number; booked: number };
type Props = { locale: Locale; items: CartItem[] };

function Checkout({ locale, lines, items }: Props & { lines: CartLine[] }) {
  const t = getDictionary(locale).shop;
  const session = useSession();
  const [type, setType] = useState<"pickup" | "delivery">("pickup");
  const [slots, setSlots] = useState<Slot[]>([]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [code, setCode] = useState("");
  // Один ключ на оформление: повторное нажатие не создаст второй заказ.
  const request = useRef({ body: "", key: "" });

  useEffect(() => {
    void getSupabase()
      .from("delivery_slots")
      .select("id,starts_at,ends_at,capacity,booked")
      .gt("starts_at", new Date().toISOString())
      .order("starts_at")
      .limit(30)
      .then(({ data }) => setSlots((data ?? []).filter((slot: Slot) => slot.booked < slot.capacity)));
  }, []);

  if (code) {
    return (
      <p role="status" className="text-lg font-semibold">
        {t.orderPlaced} № {code}.{" "}
        <Link href={`/${locale}/account`} className="underline">{t.myOrders}</Link>
      </p>
    );
  }
  if (lines.length === 0) return null;
  if (session === undefined) return <p>{t.loading}</p>;
  if (!session) return <AuthForm locale={locale} />;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const text = (name: string) => String(form.get(name) ?? "").trim() || null;
    const order = {
      p_type: type,
      p_items: lines.map((line) => ({
        item_id: items.find((item) => item.slug === line.slug)?.id,
        qty: line.qty,
        doneness: line.doneness ?? null,
      })),
      p_name: text("name"),
      p_phone: text("phone"),
      p_slot: type === "delivery" ? text("slot") : null,
      p_address: type === "delivery" ? text("address") : null,
      p_comment: text("comment"),
      ...(text("promo") ? { p_promo: text("promo") } : {}),
    };
    const body = JSON.stringify(order);
    if (request.current.body !== body) request.current = { body, key: crypto.randomUUID() };

    setBusy(true);
    setMessage("");
    const supabase = getSupabase();
    const { data: id, error } = await supabase.rpc("create_order", { ...order, p_key: request.current.key });
    if (error) {
      setMessage((t.orderErrors as Record<string, string>)[error.message] ?? t.genericError);
      setBusy(false);
      return;
    }
    const { data } = await supabase.from("orders").select("code").eq("id", id).single();
    setCode(data?.code ?? "—");
    clearCart();
  }

  const time = new Intl.DateTimeFormat(locale, { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Tashkent" });

  return (
    <form onSubmit={submit} className="space-y-4 border border-walnut/20 bg-ivory p-5 sm:p-7">
      <h2 className="text-2xl font-bold">{t.checkout}</h2>
      <fieldset className="flex gap-6">
        {(["pickup", "delivery"] as const).map((value) => (
          <label key={value} className="flex min-h-11 items-center gap-2 font-semibold">
            <input type="radio" name="type" checked={type === value} onChange={() => setType(value)} />
            {t[value]}
          </label>
        ))}
      </fieldset>
      {type === "delivery" &&
        (slots.length === 0 ? (
          <p className="font-semibold">{t.noSlots}</p>
        ) : (
          <>
            <label className="block font-semibold">
              {t.slot}
              <select name="slot" required className={inputClass}>
                {slots.map((slot) => (
                  <option key={slot.id} value={slot.id}>{time.format(new Date(slot.starts_at))}</option>
                ))}
              </select>
            </label>
            <label className="block font-semibold">
              {t.address}
              <input name="address" autoComplete="street-address" required maxLength={300} className={inputClass} />
            </label>
            <p className="text-sm text-muted">{t.deliveryFee}</p>
          </>
        ))}
      <label className="block font-semibold">
        {t.name}
        <input name="name" autoComplete="name" required maxLength={80} className={inputClass} />
      </label>
      <label className="block font-semibold">
        {t.phone}
        <input name="phone" type="tel" autoComplete="tel" required maxLength={30} className={inputClass} />
      </label>
      <label className="block font-semibold">
        {t.comment}
        <input name="comment" maxLength={500} className={inputClass} />
      </label>
      <label className="block font-semibold">
        {t.promo}
        <input name="promo" maxLength={30} className={inputClass} />
      </label>
      <p className="text-sm text-muted">{t.payment}</p>
      <p role="alert" className="font-semibold text-walnut">{message}</p>
      <button type="submit" disabled={busy || (type === "delivery" && slots.length === 0)} className={buttonClass}>{t.placeOrder}</button>
    </form>
  );
}

export function CartView({ locale, items }: Props) {
  const t = getDictionary(locale).shop;
  const stored = useCart();
  // Позиции, которых больше нет в меню, в заказ не попадают.
  const lines = stored.filter((line) => items.some((item) => item.slug === line.slug));
  if (!isShopEnabled) return <p>{t.unavailable}</p>;

  const total = lines.reduce((sum, line) => sum + (items.find((item) => item.slug === line.slug)?.priceUzs ?? 0) * line.qty, 0);
  const step = "grid size-11 place-items-center rounded border border-walnut/30 font-bold";

  return (
    <div className="grid gap-12 lg:grid-cols-2">
      <div>
        {lines.length === 0 ? (
          <p className="border border-walnut/20 bg-cream p-5 text-lg">
            {t.empty} <Link href={`/${locale}/menu`} className="font-bold underline">{getDictionary(locale).hero.viewMenu}</Link>
          </p>
        ) : (
          <>
            <ul>
              {lines.map((line) => {
                const item = items.find((entry) => entry.slug === line.slug)!;
                return (
                  <li key={lineKey(line)} className="flex flex-wrap items-center justify-between gap-3 border-b border-walnut/20 py-4">
                    <div>
                      <p className="font-bold">{item.name}</p>
                      <p className="text-sm text-muted">
                        {formatPrice(item.priceUzs, locale)}
                        {line.doneness && ` · ${line.doneness.replace("_", " ")}`}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <button type="button" className={step} aria-label={`${t.less}: ${item.name}`} onClick={() => setQuantity(line, line.qty - 1)}>−</button>
                      <span className="min-w-6 text-center tabular-nums">{line.qty}</span>
                      <button type="button" className={step} aria-label={`${t.more}: ${item.name}`} onClick={() => setQuantity(line, line.qty + 1)}>+</button>
                    </div>
                  </li>
                );
              })}
            </ul>
            <p className="mt-4 flex justify-between text-xl font-extrabold tabular-nums">
              <span>{t.total}</span>
              <span>{formatPrice(total, locale)}</span>
            </p>
          </>
        )}
      </div>
      <Checkout locale={locale} lines={lines} items={items} />
    </div>
  );
}
