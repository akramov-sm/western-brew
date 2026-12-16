"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { AuthForm } from "@/features/account/auth-form";
import { buttonClass, inputClass } from "@/features/account/fields";
import { useSession } from "@/features/account/use-session";
import type { Locale } from "@/i18n/config";
import { formatPrice, isSoldByKilogram } from "@/i18n/format";
import { getDictionary } from "@/i18n/get-dictionary";
import { isShopEnabled } from "@/lib/supabase";
import { toIso, toLocalInput } from "@/lib/time";
import { ContactFields } from "./contact-fields";
import { useSubmit } from "./use-submit";

type Props = { locale: Locale; itemId: string; itemSlug: string; priceUzs: number };

export function PreOrderView({ locale, itemId, itemSlug, priceUzs }: Props) {
  const t = getDictionary(locale).booking;
  const shop = getDictionary(locale).shop;
  const weightLabel = { ru: "Вес (целые кг)", uz: "Vazn (butun kg)", en: "Weight (whole kg)" }[locale];
  const session = useSession();
  const [portions, setPortions] = useState(1);
  // Подсказка для поля; само правило 6 часов проверяет база.
  const [earliest] = useState(() => toLocalInput(new Date(Date.now() + 6 * 3_600_000 + 60_000)));
  const { busy, message, code, submit } = useSubmit(locale, "pre_orders");

  if (!isShopEnabled) return <p>{shop.unavailable}</p>;
  if (session === undefined) return <p>{shop.loading}</p>;
  if (!session) return <AuthForm locale={locale} />;
  if (code) {
    return (
      <p role="status" className="text-lg font-semibold">
        {t.preOrdered} № {code}. <Link href={`/${locale}/account`} className="underline">{shop.account}</Link>
      </p>
    );
  }

  function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    void submit("create_pre_order", {
      p_item: itemId,
      p_portions: portions,
      p_serving_at: toIso(String(form.get("when"))),
      p_name: form.get("name"),
      p_phone: form.get("phone"),
      p_comment: form.get("comment") || null,
    });
  }

  return (
    <form onSubmit={send} className="max-w-md space-y-4">
      <label className="block font-semibold">
        {t.when}
        <input name="when" type="datetime-local" min={earliest} required className={inputClass} />
      </label>
      <label className="block font-semibold">
        {isSoldByKilogram(itemSlug) ? weightLabel : t.portions}
        <input type="number" min={1} max={20} value={portions} onChange={(event) => setPortions(Number(event.target.value))} required className={inputClass} />
      </label>
      <p className="text-xl font-extrabold tabular-nums">{shop.total}: {formatPrice(priceUzs * portions, locale)}</p>
      <ContactFields locale={locale} />
      <p className="text-sm text-muted">{shop.payment}</p>
      <p role="alert" className="font-semibold text-walnut">{message}</p>
      <button type="submit" disabled={busy} className={buttonClass}>{t.sendPreOrder}</button>
    </form>
  );
}
