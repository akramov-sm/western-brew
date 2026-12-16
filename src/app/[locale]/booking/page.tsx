import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageHero } from "@/components/ui/page-hero";
import { Section } from "@/components/ui/section";
import { BookingView } from "@/features/booking/booking-view";
import { isLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/get-dictionary";

export async function generateMetadata({ params }: PageProps<"/[locale]/booking">): Promise<Metadata> {
  const { locale } = await params;
  return isLocale(locale) ? { title: `${getDictionary(locale).reserve.title} — WESTERN BREW` } : {};
}

export default async function BookingPage({ params }: PageProps<"/[locale]/booking">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();

  return (
    <>
      <PageHero title={getDictionary(locale).reserve.title} />
      <Section>
        <p className="mb-7 text-sm text-muted">
          {{ ru: "Фотографии зон — концептуальные визуализации.", uz: "Zonalar suratlari konseptual tasvirlardir.", en: "Dining spaces are shown in concept imagery." }[locale]}
        </p>
        <BookingView locale={locale} />
      </Section>
    </>
  );
}
