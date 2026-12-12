import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PageHero } from "@/components/ui/page-hero";
import { MenuExplorer, MenuView } from "@/features/menu/menu-explorer";
import { getCategories, getMenu } from "@/features/menu/menu-source";
import { isLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/get-dictionary";

export async function generateMetadata({ params }: PageProps<"/[locale]/menu">): Promise<Metadata> {
  const { locale } = await params;
  return isLocale(locale) ? { title: `${getDictionary(locale).menu.title} — WESTERN BREW` } : {};
}

export default async function MenuPage({ params }: PageProps<"/[locale]/menu">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const { menu, menuPage, dish, signature } = getDictionary(locale);
  const [items, categories] = await Promise.all([getMenu(locale), getCategories(locale)]);
  const props = { items, categories, locale, t: { menuPage, dish, signature } };

  return (
    <>
      <PageHero title={menu.title} lead={menu.lead} />
      <Suspense fallback={<MenuView {...props} query="" />}>
        <MenuExplorer {...props} />
      </Suspense>
    </>
  );
}
