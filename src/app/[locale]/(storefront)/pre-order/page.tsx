import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { PageHero } from "@/components/ui/page-hero";
import { Section } from "@/components/ui/section";
import { PreOrderView } from "@/features/booking/pre-order-view";
import { getMenu } from "@/features/menu/menu-source";
import { isLocale } from "@/i18n/config";
import { formatMenuPrice } from "@/i18n/format";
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
        <div className="grid items-start gap-8 lg:grid-cols-[1.15fr_1fr]">
          <figure>
            <div className="relative aspect-[4/3] overflow-hidden">
              <Image src="/images/experience/signature-lamb-neck.webp" alt={item.name} fill
                sizes="(max-width: 1023px) 95vw, 600px" className="object-cover" />
            </div>
            <figcaption className="mt-2 text-xs text-muted">
              {{ ru: "Концептуальная визуализация блюда", uz: "Taomning konseptual tasviri", en: "Concept image of the dish" }[locale]}
            </figcaption>
          </figure>
          <div className="border border-walnut/20 bg-ivory p-5 sm:p-7">
            <p className="mb-5 border-b border-walnut/20 pb-4 text-xl font-extrabold tabular-nums">
              {formatMenuPrice(item.priceUzs, locale, item.slug)}
            </p>
            <PreOrderView locale={locale} itemId={item.id} itemSlug={item.slug} priceUzs={item.priceUzs} />
          </div>
        </div>
      </Section>
    </>
  );
}
