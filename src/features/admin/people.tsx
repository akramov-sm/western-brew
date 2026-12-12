"use client";

import { useEffect, useState, type FormEvent } from "react";
import { formatPrice } from "@/i18n/format";
import { getSupabase } from "@/lib/supabase";
import { field, Panel, small } from "./ui";
import { useRows } from "./use-rows";

type Stats = { label: string; value: string }[];
type Customer = { user_id: string; email: string; name: string | null; phone: string | null; is_staff: boolean; orders: number; spent_uzs: number };

async function loadStats() {
  const supabase = getSupabase();
  const [orders, reservations, preOrders] = await Promise.all([
    supabase.from("orders").select("status,total_uzs,created_at,order_items(name_snapshot,qty)").order("created_at", { ascending: false }).limit(1000),
    supabase.from("reservations").select("id", { count: "exact", head: true }).in("status", ["pending", "confirmed"]).gt("starts_at", new Date().toISOString()),
    supabase.from("pre_orders").select("id", { count: "exact", head: true }).eq("status", "pending_confirmation"),
  ]);
  const rows = orders.data ?? [];
  const day = (value: string | number) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Tashkent" }).format(new Date(value));
  const sum = (status: string) => rows.filter((row) => row.status === status).reduce((total, row) => total + Number(row.total_uzs), 0);
  const dishes = new Map<string, number>();
  rows.filter((row) => row.status !== "cancelled").forEach((row) =>
    row.order_items.forEach((item) => dishes.set(item.name_snapshot, (dishes.get(item.name_snapshot) ?? 0) + item.qty)),
  );
  const top = [...dishes].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([name, qty]) => `${name} × ${qty}`).join(", ");

  return {
    error: orders.error ?? reservations.error ?? preOrders.error,
    stats: [
      { label: "Заказов сегодня", value: String(rows.filter((row) => day(row.created_at) === day(Date.now())).length) },
      { label: "Заказов в работе", value: String(rows.filter((row) => ["new", "preparing", "ready"].includes(row.status)).length) },
      { label: "Сумма выданных заказов", value: formatPrice(sum("delivered"), "ru") },
      { label: "Предстоящих броней", value: String(reservations.count ?? 0) },
      { label: "Предзаказов ждут подтверждения", value: String(preOrders.count ?? 0) },
      { label: "Чаще всего заказывают", value: top || "Пока нет данных" },
    ] satisfies Stats,
  };
}

export function Dashboard() {
  const [result, setResult] = useState<Awaited<ReturnType<typeof loadStats>>>();
  useEffect(() => {
    void loadStats().then(setResult);
  }, []);
  if (!result) return <p>Загрузка…</p>;
  if (result.error) return <p role="alert">Ошибка: {result.error.message}</p>;

  return (
    <>
      <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {result.stats.map((stat) => (
          <div key={stat.label} className="rounded-lg border border-walnut/20 p-4">
            <dt className="text-sm text-muted">{stat.label}</dt>
            <dd className="mt-1 text-xl font-extrabold">{stat.value}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-4 text-sm text-muted">По последним 1000 заказам.</p>
    </>
  );
}

const loadCustomers = () => getSupabase().rpc("admin_customers");

export function Customers() {
  const { rows, run, ...panel } = useRows<Customer>(loadCustomers);
  const setStaff = (email: string, enabled: boolean) => {
    if (window.confirm(enabled ? `Дать ${email} доступ сотрудника к заказам и контактам гостей?` : `Забрать доступ сотрудника у ${email}?`)) {
      void run(getSupabase().rpc("admin_set_staff", { p_email: email, p_enabled: enabled }));
    }
  };

  function add(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStaff(String(new FormData(event.currentTarget).get("email")), true);
  }

  return (
    <Panel rows={rows} {...panel}>
      <form onSubmit={add} className="my-4 flex flex-wrap gap-2">
        <input name="email" type="email" required placeholder="Email сотрудника" aria-label="Email сотрудника" className={field} />
        <button type="submit" className={small}>Добавить сотрудника</button>
      </form>
      <ul>
        {rows?.map((row) => (
          <li key={row.user_id} className="flex flex-wrap items-center justify-between gap-3 border-t border-walnut/20 py-3">
            <span>
              <b>{row.name ?? "Без имени"}</b> · {row.email}{row.phone && ` · ${row.phone}`}{row.is_staff && " · сотрудник"}
              <br />
              <span className="text-muted">Заказов: {row.orders} · выдано на {formatPrice(Number(row.spent_uzs), "ru")}</span>
            </span>
            {row.is_staff && <button type="button" className={small} onClick={() => setStaff(row.email, false)}>Убрать из сотрудников</button>}
          </li>
        ))}
      </ul>
    </Panel>
  );
}
