"use client";

import { formatPrice } from "@/i18n/format";
import { getSupabase } from "@/lib/supabase";
import { formatDateTime } from "@/lib/time";
import { Panel, small } from "./ui";
import { useRows } from "./use-rows";

const labels: Record<string, string> = {
  new: "Новый", preparing: "Готовится", ready: "Готов", delivered: "Выдан", cancelled: "Отменён",
  pending_confirmation: "Ждёт подтверждения", confirmed: "Подтверждён", in_preparation: "Готовится", served: "Подан",
  pending: "Ждёт подтверждения", seated: "Гости за столом", completed: "Завершена", no_show: "Неявка",
};

type Base = { id: string; code: string; status: string; contact_name: string; contact_phone: string; comment: string | null };
type Order = Base & {
  type: string; address: string | null; total_uzs: number; created_at: string;
  order_items: { id: string; name_snapshot: string; qty: number; doneness: string | null; note: string | null }[];
};
type PreOrder = Base & { portions: number; unit_price_uzs: number; requested_serving_at: string };
type Reservation = Base & { guests: number; starts_at: string; restaurant_tables: { number: number } | null };

// Допустимые переходы повторяют правила серверных функций; проверяет их база.
const next: Record<"orders" | "pre_orders" | "reservations", Record<string, string[]>> = {
  orders: { new: ["preparing", "cancelled"], preparing: ["ready", "cancelled"], ready: ["delivered", "cancelled"] },
  pre_orders: {
    pending_confirmation: ["confirmed", "cancelled"], confirmed: ["in_preparation", "cancelled"],
    in_preparation: ["ready", "cancelled"], ready: ["served", "cancelled"],
  },
  reservations: { pending: ["confirmed", "cancelled"], confirmed: ["seated", "no_show", "cancelled"], seated: ["completed"] },
};

const loadOrders = () => getSupabase().from("orders").select("*,order_items(id,name_snapshot,qty,doneness,note)").order("created_at", { ascending: false }).limit(100);
const loadPreOrders = () => getSupabase().from("pre_orders").select("*").order("requested_serving_at", { ascending: false }).limit(100);
const loadReservations = () => getSupabase().from("reservations").select("*,restaurant_tables(number)").order("starts_at", { ascending: false }).limit(100);

function Card({ row, kind, title, details, onStatus }: {
  row: Base; kind: keyof typeof next; title: string; details: string; onStatus: (status: string) => void;
}) {
  return (
    <li className="border-t border-walnut/20 py-5">
      <p className="font-bold">№ {row.code} · {labels[row.status] ?? row.status} · {title}</p>
      <p>{row.contact_name}, {row.contact_phone}</p>
      <p className="text-muted">{details}</p>
      {row.comment && <p>Комментарий: {row.comment}</p>}
      <div className="mt-3 flex flex-wrap gap-2">
        {next[kind][row.status]?.map((status) => (
          <button key={status} type="button" className={small} onClick={() => onStatus(status)}>→ {labels[status]}</button>
        ))}
      </div>
    </li>
  );
}

export function Orders() {
  const { rows, run, ...panel } = useRows<Order>(loadOrders);
  return (
    <Panel rows={rows} {...panel}>
      <ul>
        {rows?.map((row) => (
          <Card
            key={row.id}
            row={row}
            kind="orders"
            title={`${formatPrice(row.total_uzs, "ru")} · ${row.type === "delivery" ? `доставка: ${row.address}` : "самовывоз"}`}
            details={`${formatDateTime(row.created_at, "ru")} · ${row.order_items.map((item) => `${item.name_snapshot} × ${item.qty}${item.doneness ? ` (${item.doneness})` : ""}${item.note ? ` — ${item.note}` : ""}`).join(", ")}`}
            onStatus={(status) => run(getSupabase().rpc("set_order_status", { p_id: row.id, p_status: status }))}
          />
        ))}
      </ul>
    </Panel>
  );
}

export function PreOrders() {
  const { rows, run, ...panel } = useRows<PreOrder>(loadPreOrders);
  return (
    <Panel rows={rows} {...panel}>
      <ul>
        {rows?.map((row) => (
          <Card
            key={row.id}
            row={row}
            kind="pre_orders"
            title={formatPrice(row.unit_price_uzs * row.portions, "ru")}
            details={`Подать: ${formatDateTime(row.requested_serving_at, "ru")} · порций: ${row.portions}`}
            onStatus={(status) => run(getSupabase().rpc("set_pre_order_status", { p_id: row.id, p_status: status }))}
          />
        ))}
      </ul>
    </Panel>
  );
}

export function Reservations() {
  const { rows, run, ...panel } = useRows<Reservation>(loadReservations);
  return (
    <Panel rows={rows} {...panel}>
      <ul>
        {rows?.map((row) => (
          <Card
            key={row.id}
            row={row}
            kind="reservations"
            title={`стол № ${row.restaurant_tables?.number}`}
            details={`${formatDateTime(row.starts_at, "ru")} · гостей: ${row.guests}`}
            onStatus={(status) => run(getSupabase().rpc("set_reservation_status", { p_id: row.id, p_status: status }))}
          />
        ))}
      </ul>
    </Panel>
  );
}
