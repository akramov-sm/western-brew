"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { Locale } from "@/i18n/config";
import { getDictionary } from "@/i18n/get-dictionary";
import { useCart } from "./store";

export function CartButton({ locale }: { locale: Locale }) {
  const count = useCart().reduce((sum, line) => sum + line.qty, 0);
  const pathname = usePathname();
  if (count === 0 || pathname === `/${locale}/cart`) return null;

  return (
    <Link href={`/${locale}/cart`} className="cart-shortcut fixed right-5 z-header flex min-h-12 items-center rounded-full bg-brass px-6 font-bold text-espresso shadow-lg shadow-black/30">
      {getDictionary(locale).shop.cart} · {count}
    </Link>
  );
}
