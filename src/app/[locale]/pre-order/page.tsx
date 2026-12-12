import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageHero } from "@/components/ui/page-hero";
import { Section } from "@/components/ui/section";
import { PreOrderView } from "@/features/booking/pre-order-view";
import { getMenu } from "@/features/menu/menu-source";
import { isLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/get-dictionary";

export async function generateMetadata({ params }: PageProps<"/[locale]/pre-order">): Promise<Metadata> {
  const { locale } = await params;
  return isLocale(locale) ? { title: `${getDictionary(locale).signature.title} — WESTERN BREW` } : {};
}

export default async function PreOrderPage({ params }: PageProps<"/[locale]/pre-order">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const item = (await getMenu(locale)).find((entry) => entry.isPreOrder);
  if (!item) notFound();
  const t = getDictionary(locale).signature;

  return (
    <>
      <PageHero title={t.title} lead={t.text} />
      <Section>
        <PreOrderView locale={locale} itemId={item.id} priceUzs={item.priceUzs} />
      </Section>
    </>
  );
}
