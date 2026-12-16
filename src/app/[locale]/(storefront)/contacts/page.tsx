import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { RestaurantContacts } from "@/features/experience/contacts";
import { isLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/get-dictionary";

export async function generateMetadata({ params }: PageProps<"/[locale]/contacts">): Promise<Metadata> {
  const { locale } = await params;
  return isLocale(locale) ? { title: `${getDictionary(locale).contacts.title} — WESTERN BREW` } : {};
}

export default async function ContactsPage({ params }: PageProps<"/[locale]/contacts">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return <RestaurantContacts locale={locale} standalone />;
}
