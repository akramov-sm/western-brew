import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageHero } from "@/components/ui/page-hero";
import { Section } from "@/components/ui/section";
import { isLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/get-dictionary";

export async function generateMetadata({ params }: PageProps<"/[locale]/about">): Promise<Metadata> {
  const { locale } = await params;
  return isLocale(locale) ? { title: `${getDictionary(locale).nav.about} — WESTERN BREW` } : {};
}

export default async function AboutPage({ params }: PageProps<"/[locale]/about">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = getDictionary(locale);

  return (
    <>
      <PageHero title={t.about.title} lead={t.about.text} />
      <Section>
        <ul className="grid gap-x-16 md:grid-cols-2">
          {t.advantages.items.map((item) => (
            <li key={item.title} className="border-t border-walnut/20 py-8">
              <h2 className="text-2xl font-bold">{item.title}</h2>
              <p className="mt-3 max-w-prose text-muted">{item.text}</p>
            </li>
          ))}
        </ul>
      </Section>
      <Section tone="dark">
        <h2 className="text-3xl font-bold">{t.atmosphere.title}</h2>
        <ul className="mt-8 flex flex-wrap gap-3">
          {t.atmosphere.zones.map((zone) => (
            <li key={zone} className="rounded border border-cream/25 px-5 py-3 font-semibold">
              {zone}
            </li>
          ))}
        </ul>
      </Section>
    </>
  );
}
