import Image from "next/image";
import { notFound } from "next/navigation";
import { Reveal } from "@/components/motion/reveal";
import { ButtonLink } from "@/components/ui/button-link";
import { containerClass, Section } from "@/components/ui/section";
import { getMenu } from "@/features/menu/menu-source";
import { isLocale } from "@/i18n/config";
import { formatPrice } from "@/i18n/format";
import { getDictionary } from "@/i18n/get-dictionary";

const editorial = {
  ru: {
    concept: "Концепция стейк-хауса и кофейни",
    headline: "Вкус открытого огня",
    visualization: "Концептуальная визуализация",
    signatureTitle: "Фирменное блюдо к вашему столу",
    signatureAlt: "Запечённая баранья шея с цельным картофелем на керамической тарелке",
  },
  uz: {
    concept: "Steykxaus va qahvaxona konsepsiyasi",
    headline: "Ochiq olov ta’mi",
    visualization: "Konseptual tasvir",
    signatureTitle: "Dasturxoningiz uchun maxsus taom",
    signatureAlt: "Sopol likopchada butun kartoshka bilan pishirilgan qo‘y bo‘yni",
  },
  en: {
    concept: "A steakhouse & coffee house concept",
    headline: "The taste of open fire",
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
  const menu = await getMenu(locale);
  const signature = menu.find((item) => item.isPreOrder);

  return (
    <>
      <section className="experience-hero">
        <Image src="/images/experience/dining-hall.webp" alt="" fill sizes="100vw" preload className="experience-hero-photo" />
        <div className={`${containerClass} experience-hero-content`}>
          <p className="experience-kicker">{copy.concept}</p>
          <h1>{copy.headline}</h1>
          <p className="experience-hero-lead">{t.hero.lead}</p>
          <div className="mt-7 flex flex-wrap gap-3">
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
              <p className="mt-6 text-2xl font-extrabold tabular-nums">{formatPrice(signature.priceUzs, locale)}</p>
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

      <Section>
        <Reveal>
          <h2 className={heading}>{t.advantages.title}</h2>
          <ul className="mt-8 grid gap-x-16 md:grid-cols-2">
            {t.advantages.items.map((item) => (
              <li key={item.title} className="border-t border-walnut/20 py-6">
                <h3 className="text-xl font-bold">{item.title}</h3>
                <p className="mt-2 max-w-prose text-muted">{item.text}</p>
              </li>
            ))}
          </ul>
        </Reveal>
      </Section>

      <Section tone="dark">
        <Reveal>
          <h2 className={heading}>{t.atmosphere.title}</h2>
          <ul className="mt-8 flex flex-wrap gap-3">
            {t.atmosphere.zones.map((zone) => (
              <li key={zone} className="rounded border border-cream/25 px-5 py-3 font-semibold">
                {zone}
              </li>
            ))}
          </ul>
        </Reveal>
      </Section>

      <Section id="reserve">
        <h2 className={heading}>{t.reserve.title}</h2>
        <p className="mt-4 max-w-prose text-lg text-muted">{t.reserve.text}</p>
        <ButtonLink href={`/${locale}/booking`} className="mt-6">
          {t.hero.reserve}
        </ButtonLink>
      </Section>

      <Section id="contacts" tone="cream">
        <h2 className={heading}>{t.contacts.title}</h2>
        <p className="mt-4 text-lg font-semibold">{t.contacts.city}</p>
        <p className="mt-2 max-w-prose text-muted">{t.contacts.pending}</p>
      </Section>
    </>
  );
}
