"use client";

import Link from "next/link";
import { useState } from "react";
import { useRoles } from "@/features/account/use-roles";
import { useSession } from "@/features/account/use-session";
import type { Locale } from "@/i18n/config";
import { MenuAdmin, Slots, Tables } from "./catalog";
import { FeedbackAdmin, Promos } from "./engage";
import { Customers, Dashboard } from "./people";
import { Orders, PreOrders, Reservations } from "./queues";
import { small } from "./ui";

const tabs = [
  { name: "Обзор", View: Dashboard, adminOnly: true },
  { name: "Заказы", View: Orders, adminOnly: false },
  { name: "Предзаказы", View: PreOrders, adminOnly: false },
  { name: "Брони", View: Reservations, adminOnly: false },
  { name: "Отзывы", View: FeedbackAdmin, adminOnly: false },
  { name: "Меню и цены", View: MenuAdmin, adminOnly: true },
  { name: "Доставка", View: Slots, adminOnly: true },
  { name: "Столы", View: Tables, adminOnly: true },
  { name: "Промокоды", View: Promos, adminOnly: true },
  { name: "Клиенты и персонал", View: Customers, adminOnly: true },
];

export function AdminView({ locale }: { locale: Locale }) {
  const session = useSession();
  const roles = useRoles(session?.user.id);
  const [active, setActive] = useState(tabs[0]!.name);

  if (session === null) return <p><Link href={`/${locale}/account`} className="font-bold underline">Войдите в аккаунт персонала.</Link></p>;
  if (!roles) return <p>Загрузка…</p>;
  const isAdmin = roles.includes("admin");
  if (!isAdmin && !roles.includes("staff")) return <p>Нет доступа.</p>;
  const visible = tabs.filter((tab) => isAdmin || !tab.adminOnly);
  const { View } = visible.find((tab) => tab.name === active) ?? visible[0]!;

  return (
    <>
      <nav className="mb-8 flex flex-wrap gap-2">
        {visible.map((tab) => (
          <button key={tab.name} type="button" aria-pressed={tab.name === active} onClick={() => setActive(tab.name)} className={`${small} aria-pressed:bg-espresso aria-pressed:text-cream`}>
            {tab.name}
          </button>
        ))}
      </nav>
      <View />
    </>
  );
}
