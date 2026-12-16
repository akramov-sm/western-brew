"use client";

import { useParams } from "next/navigation";
import { ButtonLink } from "@/components/ui/button-link";
import { Section } from "@/components/ui/section";
import { defaultLocale, isLocale } from "@/i18n/config";

const copy = {
  ru: { title: "Не удалось загрузить страницу", retry: "Повторить", home: "На главную" },
  uz: { title: "Sahifani yuklab bo‘lmadi", retry: "Qayta urinish", home: "Bosh sahifaga" },
  en: { title: "This page could not load", retry: "Try again", home: "Back to home" },
};

export default function ErrorPage({ reset }: { reset: () => void }) {
  const { locale } = useParams<{ locale: string }>();
  const language = isLocale(locale) ? locale : defaultLocale;
  const t = copy[language];

  return (
    <Section>
      <h1 className="experience-heading mt-14">{t.title}</h1>
      <div className="mt-6 flex flex-wrap gap-3">
        <button type="button" onClick={reset} className="min-h-12 bg-espresso px-6 font-bold text-cream">{t.retry}</button>
        <ButtonLink href={`/${language}`}>{t.home}</ButtonLink>
      </div>
    </Section>
  );
}
