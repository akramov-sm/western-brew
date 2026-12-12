"use client";

import { useState, type FormEvent } from "react";
import { formatPrice } from "@/i18n/format";
import { getSupabase } from "@/lib/supabase";
import { formatDateTime, toIso } from "@/lib/time";
import { currentPrice as price, DishForm, type AdminItem as Item } from "./dishes";
import { field, Panel, small } from "./ui";
import { useRows } from "./use-rows";

type Slot = { id: string; starts_at: string; ends_at: string; capacity: number; booked: number; is_active: boolean };
type Table = { id: string; number: number; capacity: number; min_guests: number; is_active: boolean; restaurant_zones: { code: string } | null };

const loadItems = () => getSupabase().from("menu_items").select("id,slug,is_available,category_id,portion_value,portion_unit,menu_item_translations(locale,name),menu_item_prices(id,price_uzs,valid_from),menu_item_ingredients(position,name)").is("archived_at", null).order("slug");
const loadSlots = () => getSupabase().from("delivery_slots").select("*").gt("ends_at", new Date().toISOString()).order("starts_at");
const loadTables = () => getSupabase().from("restaurant_tables").select("id,number,capacity,min_guests,is_active,restaurant_zones(code)").order("number");

const values = (event: FormEvent<HTMLFormElement>) => {
  event.preventDefault();
  return new FormData(event.currentTarget);
};

export function MenuAdmin() {
  const { rows, run, ...panel } = useRows<Item>(loadItems);
  // "new" — форма нового блюда, иначе id редактируемого.
  const [editing, setEditing] = useState<string>();
  const [saved, setSaved] = useState("");
  const done = (message: string) => {
    setEditing(undefined);
    setSaved(message);
    void panel.reload();
  };
  const [query, setQuery] = useState("");
  const name = (item: Item) => item.menu_item_translations.find((entry) => entry.locale === "en")?.name ?? item.slug;
  const found = rows?.filter((item) => name(item).toLowerCase().includes(query.trim().toLowerCase()));

  return (
    <Panel rows={rows} {...panel}>
      <p className="my-3 text-sm text-muted">Изменения появляются на сайте примерно через минуту.</p>
      <p role="status" className="font-semibold">{saved}</p>
      {editing === "new" ? <DishForm onDone={done} /> : <button type="button" className={`${small} mb-3 mr-3`} onClick={() => setEditing("new")}>Новое блюдо</button>}
      <input value={query} onChange={(event) => setQuery(event.target.value)} aria-label="Поиск блюда" placeholder="Поиск блюда" className={`${field} w-full max-w-sm`} />
      <ul className="mt-4">
        {found?.slice(0, 30).map((item) => (
          <li key={item.id} className="flex flex-wrap items-center justify-between gap-3 border-t border-walnut/20 py-3">
            <span className="font-bold">{name(item)}{!item.is_available && " · скрыто"}</span>
            <span className="flex flex-wrap items-center gap-2">
              <button type="button" className={small} onClick={() => setEditing(item.id)}>Изменить</button>
              <form
                key={price(item)}
                className="flex gap-2"
                onSubmit={(event) => {
                  const next = Number(values(event).get("price"));
                  if (next !== price(item) && window.confirm(`${name(item)}: новая цена ${formatPrice(next, "ru")}?`)) {
                    void run(getSupabase().from("menu_item_prices").insert({ item_id: item.id, price_uzs: next, status: "approved" }));
                  }
                }}
              >
                <input name="price" type="number" min={0} step={500} required defaultValue={price(item)} aria-label={`Цена: ${name(item)}`} className={`${field} w-32`} />
                <button type="submit" className={small}>Сохранить цену</button>
              </form>
              <button type="button" className={small} onClick={() => run(getSupabase().from("menu_items").update({ is_available: !item.is_available }).eq("id", item.id))}>
                {item.is_available ? "Скрыть" : "Вернуть"}
              </button>
            </span>
            {editing === item.id && <div className="w-full"><DishForm item={item} onDone={done} /></div>}
          </li>
        ))}
      </ul>
      {found && found.length > 30 && <p className="mt-3 text-muted">Показаны 30 из {found.length}. Уточните поиск.</p>}
    </Panel>
  );
}

export function Slots() {
  const { rows, run, ...panel } = useRows<Slot>(loadSlots);

  function add(event: FormEvent<HTMLFormElement>) {
    const form = values(event);
    const start = toIso(String(form.get("start")));
    const end = new Date(Date.parse(start) + Number(form.get("minutes")) * 60_000).toISOString();
    void run(getSupabase().from("delivery_slots").insert({ starts_at: start, ends_at: end, capacity: Number(form.get("capacity")) }));
  }

  return (
    <Panel rows={rows} {...panel}>
      <form onSubmit={add} className="my-4 flex flex-wrap items-end gap-3">
        <label className="font-semibold">Начало<input name="start" type="datetime-local" required className={`${field} block`} /></label>
        <label className="font-semibold">Минут<input name="minutes" type="number" min={15} defaultValue={60} required className={`${field} block w-24`} /></label>
        <label className="font-semibold">Лимит заказов<input name="capacity" type="number" min={1} defaultValue={5} required className={`${field} block w-28`} /></label>
        <button type="submit" className={small}>Добавить интервал</button>
      </form>
      <ul>
        {rows?.map((slot) => (
          <li key={slot.id} className="flex flex-wrap items-center justify-between gap-3 border-t border-walnut/20 py-3">
            <span>{formatDateTime(slot.starts_at, "ru")} · занято {slot.booked} из {slot.capacity}{!slot.is_active && " · выключен"}</span>
            <button type="button" className={small} onClick={() => run(getSupabase().from("delivery_slots").update({ is_active: !slot.is_active }).eq("id", slot.id))}>
              {slot.is_active ? "Выключить" : "Включить"}
            </button>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

export function Tables() {
  const { rows, run, ...panel } = useRows<Table>(loadTables);

  function save(event: FormEvent<HTMLFormElement>, id: string) {
    const form = values(event);
    void run(getSupabase().from("restaurant_tables").update({ min_guests: Number(form.get("min")), capacity: Number(form.get("max")) }).eq("id", id));
  }

  return (
    <Panel rows={rows} {...panel}>
      <button
        type="button"
        className={`${small} my-3`}
        onClick={() => window.confirm("Столы на схеме соответствуют настоящему залу? Предупреждение о демо-схеме исчезнет.") && run(getSupabase().from("restaurant_settings").update({ value: { demo: false } }).eq("key", "floor_plan"))}
      >
        Убрать пометку «демо-схема»
      </button>
      <ul>
        {rows?.map((table) => (
          <li key={table.id} className="flex flex-wrap items-center justify-between gap-3 border-t border-walnut/20 py-3">
            <span className="font-bold">№ {table.number} · {table.restaurant_zones?.code}{!table.is_active && " · выключен"}</span>
            <span className="flex flex-wrap items-center gap-2">
              <form onSubmit={(event) => save(event, table.id)} className="flex items-center gap-2">
                <input name="min" type="number" min={1} defaultValue={table.min_guests} required aria-label="Минимум гостей" className={`${field} w-20`} />
                <input name="max" type="number" min={1} defaultValue={table.capacity} required aria-label="Максимум гостей" className={`${field} w-20`} />
                <button type="submit" className={small}>Сохранить</button>
              </form>
              <button type="button" className={small} onClick={() => run(getSupabase().from("restaurant_tables").update({ is_active: !table.is_active }).eq("id", table.id))}>
                {table.is_active ? "Выключить" : "Включить"}
              </button>
            </span>
          </li>
        ))}
      </ul>
    </Panel>
  );
}
