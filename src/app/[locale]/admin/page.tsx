import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageHero } from "@/components/ui/page-hero";
import { Section } from "@/components/ui/section";
import { AdminView } from "@/features/admin/admin-view";
import { isLocale } from "@/i18n/config";

export const metadata: Metadata = { title: "Админ-панель — WESTERN BREW", robots: { index: false, follow: false } };

export default async function AdminPage({ params }: PageProps<"/[locale]/admin">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();

  return (
    <>
      <PageHero title="Админ-панель" />
      <Section>
        <AdminView locale={locale} />
      </Section>
    </>
  );
}
