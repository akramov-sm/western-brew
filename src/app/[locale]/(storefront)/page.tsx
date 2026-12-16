import Image from "next/image";
import { notFound } from "next/navigation";
import { Reveal } from "@/components/motion/reveal";
import { ButtonLink } from "@/components/ui/button-link";
import { containerClass, Section } from "@/components/ui/section";
import { RestaurantContacts } from "@/features/experience/contacts";
import { HomeStories } from "@/features/experience/home-stories";
import { getCategories, getMenu } from "@/features/menu/menu-source";
import { isLocale } from "@/i18n/config";
import { formatMenuPrice } from "@/i18n/format";
import { getDictionary } from "@/i18n/get-dictionary";

const editorial = {
  ru: {
    concept: "Концепция стейк-хауса и кофейни",
    headline: "Вкус открытого огня.",
    accent: "Тепло Запада.",
    visualization: "Концептуальная визуализация",
    signatureTitle: "Фирменное блюдо к вашему столу",
    signatureAlt: "Запечённая баранья шея с цельным картофелем на керамической тарелке",
  },
  uz: {
    concept: "Steykxaus va qahvaxona konsepsiyasi",
    headline: "Ochiq olov ta’mi.",
    accent: "G‘arbning iliqligi.",
    visualization: "Konseptual tasvir",
    signatureTitle: "Dasturxoningiz uchun maxsus taom",
    signatureAlt: "Sopol likopchada butun kartoshka bilan pishirilgan qo‘y bo‘yni",
  },
  en: {
    concept: "A steakhouse & coffee house concept",
    headline: "The taste of open fire.",
    accent: "The warmth of the West.",
    visualization: "Concept imagery",
    signatureTitle: "A Signature Dish, Prepared Just for You",
    signatureAlt: "Roasted lamb neck with whole potatoes on a ceramic plate",
  },
};

const heading = "text-[clamp(1.75rem,3vw,2.5rem)] font-bold leading-tight";

export default async function HomePage({ params }: PageProps<"/[locale]">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = getDictionary(locale);
  const copy = editorial[locale];
  const [menu, categories] = await Promise.all([getMenu(locale), getCategories(locale)]);
  const signature = menu.find((item) => item.isPreOrder);

  return (
    <>
      <section className="experience-hero">
        <Image src="/images/experience/dining-hall.webp" alt="" fill sizes="100vw" preload className="experience-hero-photo" />
        <div className={`${containerClass} experience-hero-content`}>
          <p className="experience-wordmark" aria-hidden="true">Western Brew</p>
          <p className="experience-kicker">{copy.concept}</p>
          <h1>{copy.headline} <em>{copy.accent}</em></h1>
          <p className="experience-hero-lead">{t.hero.lead}</p>
          <div className="experience-actions mt-7 flex flex-wrap justify-center gap-3">
            <ButtonLink href={`/${locale}/menu`}>{t.hero.viewMenu}</ButtonLink>
            <ButtonLink href={`/${locale}/booking`} variant="outline">{t.hero.reserve}</ButtonLink>
          </div>
          <p className="mt-7 text-xs font-semibold text-cream/85">{copy.visualization}</p>
        </div>
      </section>

      <Section id="about">
        <Reveal className="grid gap-6 md:grid-cols-2 md:gap-16">
          <h2 className={heading}>{t.about.title}</h2>
          <p className="max-w-prose text-lg text-muted">{t.about.text}</p>
        </Reveal>
      </Section>

      {signature && (
        <Section tone="dark">
          <Reveal className="grid items-center gap-9 md:grid-cols-[1.15fr_1fr] lg:gap-16">
            <figure>
              <div className="relative aspect-[4/3] overflow-hidden">
                <Image src="/images/experience/signature-lamb-neck.webp" alt={copy.signatureAlt} fill
                  sizes="(max-width: 767px) 100vw, (max-width: 1200px) 52vw, 590px" className="object-cover" />
              </div>
              <figcaption className="mt-2 text-xs text-cream/75">{copy.visualization}</figcaption>
            </figure>
            <div>
              <p className="font-semibold text-cream">{t.signature.badge}</p>
              <h2 className={`${heading} mt-3`}>{copy.signatureTitle}</h2>
              <p className="mt-5 text-lg text-cream/85">{t.signature.text}</p>
              <p className="mt-6 text-2xl font-extrabold tabular-nums">{formatMenuPrice(signature.priceUzs, locale, signature.slug)}</p>
              <ButtonLink href={`/${locale}/pre-order`} className="mr-3 mt-6">
                {t.booking.preOrderButton}
              </ButtonLink>
              <ButtonLink href={`/${locale}/menu/${signature.slug}`} variant="outline" className="mt-6">
                {t.signature.more}
              </ButtonLink>
            </div>
          </Reveal>
        </Section>
      )}

      <HomeStories locale={locale} categories={categories} />

      <RestaurantContacts locale={locale} />
    </>
  );
}
