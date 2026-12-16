import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageHero } from "@/components/ui/page-hero";
import { Section } from "@/components/ui/section";
import { Chat } from "@/features/assistant/chat";
import { isLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/get-dictionary";

export async function generateMetadata({ params }: PageProps<"/[locale]/assistant">): Promise<Metadata> {
  const { locale } = await params;
  return isLocale(locale) ? { title: `${getDictionary(locale).assistant.title} — WESTERN BREW` } : {};
}

export default async function AssistantPage({ params }: PageProps<"/[locale]/assistant">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = getDictionary(locale).assistant;

  return (
    <>
      <PageHero title={t.title} lead={t.lead} />
      <Section>
        <Chat locale={locale} />
      </Section>
    </>
  );
}
