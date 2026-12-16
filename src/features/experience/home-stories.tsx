import Image from "next/image";
import Link from "next/link";
import { Reveal } from "@/components/motion/reveal";
import { ButtonLink } from "@/components/ui/button-link";
import { Section } from "@/components/ui/section";
import type { Category } from "@/features/menu/types";
import type { Locale } from "@/i18n/config";
import { getDictionary } from "@/i18n/get-dictionary";
import { ExperienceGallery } from "./gallery";
import { experiencePhoto, spaceIds } from "./spaces";

const copy = {
  ru: {
    menu: "От первого эспрессо до ужина у огня", gallery: "Пространство WESTERN BREW",
    visualization: "Концептуальные визуализации интерьера",
    reserve: "Выберите место для своего вечера",
    telegram: "WESTERN BREW в Telegram", telegramLead: "Откройте меню, бронирование и помощника прямо в Telegram.",
    open: "Открыть в Telegram", close: "Закрыть галерею", previous: "Предыдущий снимок", next: "Следующий снимок",
  },
  uz: {
    menu: "Birinchi espressodan ochiq olov yonidagi kechki ovqatgacha", gallery: "WESTERN BREW interyeri",
    visualization: "Interyerning konseptual tasvirlari",
    reserve: "Kechangiz uchun joy tanlang",
    telegram: "WESTERN BREW Telegram’da", telegramLead: "Menyu, stol band qilish va yordamchini Telegram’da oching.",
    open: "Telegram’da ochish", close: "Galereyani yopish", previous: "Oldingi surat", next: "Keyingi surat",
  },
  en: {
    menu: "From the first espresso to dinner by the fire", gallery: "Inside WESTERN BREW",
    visualization: "Concept imagery of the interior",
    reserve: "Find a table for your evening",
    telegram: "WESTERN BREW on Telegram", telegramLead: "Open the menu, reservations and concierge inside Telegram.",
    open: "Open in Telegram", close: "Close gallery", previous: "Previous photo", next: "Next photo",
  },
};

export function HomeStories({ locale, categories }: { locale: Locale; categories: Category[] }) {
  const t = getDictionary(locale);
  const labels = copy[locale];
  const featured = [
    { photo: experiencePhoto("kitchen", locale), slugs: ["steaks-grill", "main-courses"] },
    { photo: experiencePhoto("bar", locale), slugs: ["breakfast", "coffee"] },
  ];
  const configuredBot = process.env.NEXT_PUBLIC_TELEGRAM_BOT_USERNAME?.trim().replace(/^@/, "");
  const username = configuredBot && /^[A-Za-z0-9_]{5,32}$/.test(configuredBot) ? configuredBot : "western_brew_tashkent_bot";
  const telegram = `https://t.me/${username}`;
  const windowSeat = experiencePhoto("window", locale);

  return (
    <>
      <Section id="discover-menu">
        <Reveal>
          <div className="mb-8 flex flex-wrap items-end justify-between gap-5 sm:mb-12">
            <h2 className="experience-heading max-w-3xl">{labels.menu}</h2>
            <ButtonLink href={`/${locale}/menu`}>{t.hero.viewMenu}</ButtonLink>
          </div>
          <div className="grid gap-6 md:grid-cols-[1.25fr_1fr] md:items-start">
            {featured.map(({ photo, slugs }, index) => (
              <figure key={photo.src} className={index === 1 ? "md:mt-16" : undefined}>
                <div className="relative aspect-[4/3] overflow-hidden">
                  <Image src={photo.src} alt={photo.title} fill sizes="(max-width: 767px) 100vw, 55vw" className="object-cover" />
                </div>
                <figcaption className="flex flex-wrap gap-x-5 border-b border-walnut/20 py-3">
                  {slugs.map((slug) => {
                    const category = categories.find((entry) => entry.slug === slug);
                    return category && (
                      <Link className="inline-flex min-h-11 items-center text-sm font-bold underline decoration-brass underline-offset-4"
                        key={slug} href={`/${locale}/menu#${slug}`}>{category.name} <span aria-hidden="true" className="ml-2">↗</span></Link>
                    );
                  })}
                </figcaption>
              </figure>
            ))}
          </div>
        </Reveal>
      </Section>

      <Section id="gallery" tone="cream">
        <h2 className="experience-heading">{labels.gallery}</h2>
        <p className="mb-7 mt-3 text-sm text-muted">{labels.visualization}</p>
        <ExperienceGallery photos={spaceIds.map((id) => experiencePhoto(id, locale))} labels={labels} />
      </Section>

      <section id="reserve" className="experience-reserve">
        <Image src={windowSeat.src} alt="" fill sizes="100vw" className="object-cover" />
        <div className="relative mx-auto w-full max-w-[1200px] px-5 py-24 sm:px-8 sm:py-36">
          <h2 className="experience-heading max-w-[17ch]">{labels.reserve}</h2>
          <p className="mt-4 max-w-sm text-cream">{t.reserve.text}</p>
          <ButtonLink href={`/${locale}/booking`} className="mt-7">{t.hero.reserve}</ButtonLink>
        </div>
      </section>

      <Section id="telegram">
        <div className="flex flex-wrap items-end justify-between gap-6 border-y border-walnut/20 py-9">
          <div>
            <h2 className="experience-heading">{labels.telegram}</h2>
            <p className="mt-3 text-muted">{labels.telegramLead}</p>
          </div>
          <a href={telegram} className="inline-flex min-h-12 items-center gap-2 bg-espresso px-5 font-bold text-cream hover:bg-walnut">
            {labels.open} <span aria-hidden="true">↗</span>
          </a>
        </div>
      </Section>
    </>
  );
}
