import Link from "next/link";
import { AddToCart } from "@/features/cart/add-to-cart";
import type { Locale } from "@/i18n/config";
import { formatMenuPrice } from "@/i18n/format";
import { DishPhoto } from "./dish-photo";
import { FavoriteButton } from "./favorites";
import type { MenuItem } from "./types";

type Props = { item: MenuItem; locale: Locale; preOrderLabel: string };

export function DishCard({ item, locale, preOrderLabel }: Props) {
  return (
    <article className="flex h-full flex-col items-start border border-walnut/15 bg-ivory">
      <Link href={`/${locale}/menu/${item.slug}`} className="group flex w-full flex-1 flex-col">
        <DishPhoto item={item} sizes="(min-width: 1024px) 380px, (min-width: 640px) 50vw, 100vw" />
        <div className="flex flex-1 flex-col px-5 pb-4 pt-5">
          {item.isPreOrder && <p className="mb-3 border-l border-brass pl-3 text-xs font-bold">{preOrderLabel}</p>}
          <h3 className="text-lg font-extrabold leading-snug group-hover:underline group-hover:decoration-brass">{item.name}</h3>
          {item.ingredients && <p className="mt-2 line-clamp-2 text-sm text-muted">{item.ingredients}</p>}
          <p className="mt-auto flex flex-wrap items-baseline justify-between gap-2 pt-4 tabular-nums">
            <span className="font-extrabold">{formatMenuPrice(item.priceUzs, locale, item.slug)}</span>
            {item.size && <span className="text-sm text-muted">{item.size}</span>}
          </p>
        </div>
      </Link>
      <div className="flex flex-wrap items-center gap-2 px-5 pb-5">
        {!item.isPreOrder && !item.hasDoneness && <AddToCart slug={item.slug} locale={locale} />}
        <FavoriteButton slug={item.slug} name={item.name} locale={locale} />
      </div>
    </article>
  );
}
