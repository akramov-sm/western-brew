import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ButtonLink } from "@/components/ui/button-link";
import { containerClass, Section } from "@/components/ui/section";
import { AddToCart } from "@/features/cart/add-to-cart";
import { DishCard } from "@/features/menu/dish-card";
import { PhotoCredit } from "@/features/menu/photo-credit";
import { DishPhoto } from "@/features/menu/dish-photo";
import { FavoriteButton } from "@/features/menu/favorites";
import { getCategories, getMenu } from "@/features/menu/menu-source";
import { isLocale } from "@/i18n/config";
import { formatMenuPrice } from "@/i18n/format";
import { getDictionary } from "@/i18n/get-dictionary";

type Props = PageProps<"/[locale]/menu/[slug]">;

// Новые позиции из базы получают страницу без пересборки сайта.
export const dynamicParams = true;
export const generateStaticParams = async () => (await getMenu("en")).map(({ slug }) => ({ slug }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params;
  if (!isLocale(locale)) return {};
  const item = (await getMenu(locale)).find((entry) => entry.slug === slug);
  return item ? { title: `${item.name} — WESTERN BREW`, description: item.ingredients } : {};
}

export default async function DishPage({ params }: Props) {
  const { locale, slug } = await params;
  if (!isLocale(locale)) notFound();
  const [menu, categories] = await Promise.all([getMenu(locale), getCategories(locale)]);
  const item = menu.find((entry) => entry.slug === slug);
  if (!item) notFound();
  const t = getDictionary(locale);
  const category = categories.find((entry) => entry.slug === item.category);
  const related = menu.filter((entry) => entry.category === item.category && entry.slug !== item.slug).slice(0, 3);
  const facts = [
    { term: t.dish.size, value: item.size || t.dish.notConfirmed },
    { term: t.dish.nutrition, value: t.dish.notConfirmed },
    { term: t.dish.allergens, value: t.dish.notConfirmed },
  ];

  return (
    <>
      <div className="bg-espresso pb-16 pt-28 text-cream">
        <div className={containerClass}>
          <Link href={`/${locale}/menu#${item.category}`} className="inline-flex min-h-11 items-center text-sm font-semibold text-brass">
            ← {category?.name}
          </Link>
          <div className={item.image ? "mt-4 grid gap-10 lg:grid-cols-[1.15fr_1fr]" : "mt-4 max-w-2xl"}>
            {item.image && (
              <div>
                <DishPhoto item={item} sizes="(min-width: 1024px) 570px, 100vw" priority />
                <PhotoCredit item={item} locale={locale} />
              </div>
            )}
            <div>
              <div className="flex items-start justify-between gap-3">
                <h1 className="text-[clamp(2rem,4.2vw,4rem)] font-extrabold leading-tight tracking-tight wrap-anywhere">{item.name}</h1>
                <FavoriteButton slug={item.slug} name={item.name} locale={locale} />
              </div>
              <p className="mt-4 text-3xl font-extrabold tabular-nums text-brass">{formatMenuPrice(item.priceUzs, locale, item.slug)}</p>
              <h2 className="mt-8 font-bold">{t.dish.ingredients}</h2>
              <p className="mt-2 max-w-prose text-cream/85">{item.ingredients}</p>
              <dl className="mt-8 border-t border-cream/20">
                {facts.map((fact) => (
                  <div key={fact.term} className="flex justify-between gap-6 border-b border-cream/20 py-3">
                    <dt className="text-cream/70">{fact.term}</dt>
                    <dd className="text-right font-semibold">{fact.value}</dd>
                  </div>
                ))}
              </dl>
              {!item.isPreOrder && (
                <div className="mt-8">
                  <AddToCart slug={item.slug} locale={locale} withDoneness={item.hasDoneness} />
                </div>
              )}
              {item.isPreOrder && (
                <div className="mt-8 border-l border-brass pl-5">
                  <p className="font-bold">{t.signature.badge}</p>
                  <p className="mt-2 text-cream/85">{t.signature.text}</p>
                  <ButtonLink href={`/${locale}/pre-order`} className="mt-4">
                    {t.booking.preOrderButton}
                  </ButtonLink>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
      <Section>
        <h2 className="text-2xl font-bold">{t.dish.related}</h2>
        <ul className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {related.map((entry) => (
            <li key={entry.slug}>
              <DishCard item={entry} locale={locale} preOrderLabel={t.signature.badge} />
            </li>
          ))}
        </ul>
      </Section>
    </>
  );
}
