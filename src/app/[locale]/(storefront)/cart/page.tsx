import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageHero } from "@/components/ui/page-hero";
import { Section } from "@/components/ui/section";
import { CartView } from "@/features/cart/cart-view";
import { getAllMenu } from "@/features/menu/menu-source";
import { isLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/get-dictionary";

export async function generateMetadata({ params }: PageProps<"/[locale]/cart">): Promise<Metadata> {
  const { locale } = await params;
  return isLocale(locale) ? { title: `${getDictionary(locale).shop.cart} — WESTERN BREW` } : {};
}

export default async function CartPage({ params }: PageProps<"/[locale]/cart">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const items = (await getAllMenu(locale))
    .filter((item) => !item.isPreOrder)
    .map(({ id, slug, name, priceUzs }) => ({ id, slug, name, priceUzs }));

  return (
    <>
      <PageHero title={getDictionary(locale).shop.cart} />
      <Section>
        <CartView locale={locale} items={items} />
      </Section>
    </>
  );
}
