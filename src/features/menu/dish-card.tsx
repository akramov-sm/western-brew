import Link from "next/link";
import { AddToCart } from "@/features/cart/add-to-cart";
import type { Locale } from "@/i18n/config";
import { formatPrice } from "@/i18n/format";
import { DishPhoto } from "./dish-photo";
import type { MenuItem } from "./types";

type Props = { item: MenuItem; locale: Locale; placeholder: string; preOrderLabel: string };

export function DishCard({ item, locale, placeholder, preOrderLabel }: Props) {
  return (
    <div className="flex h-full flex-col items-start gap-3">
    <Link href={`/${locale}/menu/${item.slug}`} className="group flex w-full flex-1 flex-col">
      <DishPhoto item={item} placeholder={placeholder} sizes="(min-width: 1024px) 380px, (min-width: 640px) 50vw, 100vw" />
      {item.isPreOrder && <p className="mt-3 border-l border-brass pl-3 text-sm font-semibold">{preOrderLabel}</p>}
      <h3 className="mt-3 text-lg font-bold leading-snug group-hover:underline group-hover:decoration-brass">{item.name}</h3>
      <p className="mt-1 line-clamp-2 text-sm text-muted">{item.ingredients}</p>
      <p className="mt-auto flex items-baseline justify-between pt-3 tabular-nums">
        <span className="font-extrabold">{formatPrice(item.priceUzs, locale)}</span>
        {item.size && <span className="text-sm text-muted">{item.size}</span>}
      </p>
    </Link>
    {!item.isPreOrder && !item.hasDoneness && <AddToCart slug={item.slug} locale={locale} />}
    </div>
  );
}
