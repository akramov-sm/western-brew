"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { favoritesLabel } from "@/features/menu/favorites";
import type { Locale } from "@/i18n/config";
import { formatPrice } from "@/i18n/format";
import { getDictionary } from "@/i18n/get-dictionary";
import { getSupabase, isShopEnabled } from "@/lib/supabase";
import { AuthForm } from "./auth-form";
import { buttonClass } from "./fields";
import { MyBookings } from "./my-bookings";
import { MyFeedback } from "./my-feedback";
import { useRoles } from "./use-roles";
import { useSession } from "./use-session";

type Order = {
  id: string;
  code: string;
  status: "new" | "preparing" | "ready" | "delivered" | "cancelled";
  type: "delivery" | "pickup";
  total_uzs: number;
  created_at: string;
  order_items: { id: string; name_snapshot: string; qty: number }[];
};

function Orders({ locale, userId }: { locale: Locale; userId: string }) {
  const t = getDictionary(locale).shop;
  const [orders, setOrders] = useState<Order[]>();
  const [message, setMessage] = useState("");

  const fetchOrders = useCallback(
    () =>
      getSupabase()
        .from("orders")
        .select("id,code,status,type,total_uzs,created_at,order_items(id,name_snapshot,qty)")
        // Персоналу база разрешает читать все заказы, а здесь нужны только свои.
        .eq("user_id", userId)
        .order("created_at", { ascending: false }),
    [userId],
  );

  const show = useCallback(
    ({ data, error }: Awaited<ReturnType<typeof fetchOrders>>) => {
      if (error) setMessage(t.genericError);
      else setOrders(data as Order[]);
    },
    [t.genericError],
  );

  const refresh = () => fetchOrders().then(show);

  useEffect(() => {
    void fetchOrders().then(show);
  }, [fetchOrders, show]);

  async function cancel(id: string) {
    const { error } = await getSupabase().rpc("set_order_status", { p_id: id, p_status: "cancelled" });
    setMessage(error ? t.genericError : "");
    await refresh();
  }

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-2xl font-bold">{t.myOrders}</h2>
        <button type="button" onClick={refresh} className="min-h-11 underline">{t.refresh}</button>
      </div>
      <p role="status" className="font-semibold">{message}</p>
      {orders?.length === 0 && <p className="mt-4 text-muted">{t.noOrders}</p>}
      <ul className="mt-4">
        {orders?.map((order) => (
          <li key={order.id} className="border-t border-walnut/20 py-5">
            <p className="flex flex-wrap justify-between gap-2 font-bold">
              <span>№ {order.code} · {t.statuses[order.status]}</span>
              <span className="tabular-nums">{formatPrice(order.total_uzs, locale)}</span>
            </p>
            <p className="text-sm text-muted">
              {new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Tashkent" }).format(new Date(order.created_at))}
              {" · "}
              {order.type === "delivery" ? t.delivery : t.pickup}
            </p>
            <p className="mt-2">{order.order_items.map((item) => `${item.name_snapshot} × ${item.qty}`).join(", ")}</p>
            {order.status === "new" && (
              <button type="button" onClick={() => cancel(order.id)} className="mt-2 min-h-11 underline">{t.cancelOrder}</button>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

export function AccountView({ locale }: { locale: Locale }) {
  const t = getDictionary(locale).shop;
  const session = useSession();
  const roles = useRoles(session?.user.id);
  if (!isShopEnabled) return <p>{t.unavailable}</p>;
  if (session === undefined) return <p>{t.loading}</p>;
  if (!session) return (
    <div className="max-w-lg space-y-4 border border-walnut/20 bg-ivory p-5 sm:p-7">
      <AuthForm locale={locale} />
      <Link href={`/${locale}/menu?saved=1`} className="inline-flex min-h-11 items-center font-bold underline">{favoritesLabel[locale]}</Link>
    </div>
  );

  return (
    <div className="space-y-8 [&>div]:border-b [&>div]:border-walnut/20 [&>div]:pb-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <p className="font-semibold">{session.user.email}</p>
        {roles && roles.some((role) => role !== "customer") && (
          <Link href={`/${locale}/admin`} className="min-h-11 font-bold underline">Админ-панель</Link>
        )}
        <Link href={`/${locale}/menu?saved=1`} className="inline-flex min-h-11 items-center font-bold underline">{favoritesLabel[locale]}</Link>
        <button type="button" onClick={() => getSupabase().auth.signOut()} className={buttonClass}>{t.signOut}</button>
      </div>
      <Orders key={session.user.id} locale={locale} userId={session.user.id} />
      <MyBookings key={`b-${session.user.id}`} locale={locale} userId={session.user.id} />
      <MyFeedback key={`f-${session.user.id}`} locale={locale} userId={session.user.id} />
    </div>
  );
}
