import Link from "next/link";
import { notFound } from "next/navigation";
import { Parallax } from "@/components/motion/parallax";
import { Reveal } from "@/components/motion/reveal";
import { ButtonLink } from "@/components/ui/button-link";
import { containerClass, Section } from "@/components/ui/section";
import { DishCard } from "@/features/menu/dish-card";
import { getCategories, getMenu } from "@/features/menu/menu-source";
import { isLocale } from "@/i18n/config";
import { formatPrice } from "@/i18n/format";
import { getDictionary } from "@/i18n/get-dictionary";

const heading = "text-[clamp(1.75rem,3vw,2.5rem)] font-bold leading-tight";
const featuredSlugs = ["tomahawk-steak", "western-signature-burger", "western-sunset"];

export default async function HomePage({ params }: PageProps<"/[locale]">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = getDictionary(locale);
  const [menu, categories] = await Promise.all([getMenu(locale), getCategories(locale)]);
  const signature = menu.find((item) => item.isPreOrder);
  const featured = menu.filter((item) => featuredSlugs.includes(item.slug));

  return (
    <>
      <section className="relative isolate flex min-h-svh items-end overflow-hidden bg-espresso text-cream">
        {/* Временный фон: фотографий ресторана пока нет. */}
        <Parallax className="absolute inset-0 -z-10 bg-[radial-gradient(120%_80%_at_75%_20%,#8a5a34_0%,#493326_35%,#211a16_75%)]" />
        <div className={`${containerClass} pb-16 pt-32 sm:pb-24`}>
          <h1 className="max-w-4xl text-[clamp(2.75rem,8vw,6rem)] font-extrabold leading-[1.02] tracking-tight">
            {t.hero.title}
          </h1>
          <div className="mt-8 flex flex-col gap-8 border-t border-brass/60 pt-8 md:flex-row md:items-center md:justify-between">
            <p className="max-w-md text-lg text-cream/85">{t.hero.lead}</p>
            <div className="flex flex-wrap gap-3">
              <ButtonLink href={`/${locale}/menu`}>{t.hero.viewMenu}</ButtonLink>
              <ButtonLink href="#reserve" variant="outline">
                {t.hero.reserve}
              </ButtonLink>
            </div>
          </div>
        </div>
      </section>

      <Section id="about">
        <Reveal className="grid gap-6 md:grid-cols-2 md:gap-16">
          <h2 className={heading}>{t.about.title}</h2>
          <p className="max-w-prose text-lg text-muted">{t.about.text}</p>
        </Reveal>
      </Section>

      {signature && (
        <Section tone="wood">
          <Reveal className="max-w-2xl border-l border-brass pl-6 sm:pl-10">
            <p className="font-semibold text-cream">{t.signature.badge}</p>
            <h2 className={`${heading} mt-3`}>{t.signature.title}</h2>
            <p className="mt-5 text-lg text-cream/85">{t.signature.text}</p>
            <p className="mt-6 text-2xl font-extrabold tabular-nums">{formatPrice(signature.priceUzs, locale)}</p>
            <p className="mt-2 text-sm text-cream/75">{t.signature.soon}</p>
            <ButtonLink href={`/${locale}/menu/${signature.slug}`} variant="outline" className="mt-6">
              {t.signature.more}
            </ButtonLink>
          </Reveal>
        </Section>
      )}

      <Section>
        <h2 className={heading}>{t.featured.title}</h2>
        <ul className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {featured.map((item) => (
            <li key={item.slug}>
              <DishCard item={item} locale={locale} placeholder={t.dish.photoSoon} preOrderLabel={t.signature.badge} />
            </li>
          ))}
        </ul>
      </Section>

      <Section id="menu" tone="cream">
        <Reveal>
          <h2 className={heading}>{t.menu.title}</h2>
          <p className="mt-4 max-w-prose text-muted">{t.menu.lead}</p>
          <ul className="mt-10 grid gap-x-16 md:grid-cols-2">
            {categories.map((category) => (
              <li key={category.slug} className="border-b border-walnut/20">
                <Link href={`/${locale}/menu#${category.slug}`} className="flex min-h-14 items-baseline justify-between gap-4 py-4 hover:underline">
                  <span className="text-xl font-bold">{category.name}</span>
                  <span className="whitespace-nowrap text-sm tabular-nums text-muted">
                    {menu.filter((item) => item.category === category.slug).length} {t.menu.items}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </Reveal>
      </Section>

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
      </Section>

      <Section id="contacts" tone="cream">
        <h2 className={heading}>{t.contacts.title}</h2>
        <p className="mt-4 text-lg font-semibold">{t.contacts.city}</p>
        <p className="mt-2 max-w-prose text-muted">{t.contacts.pending}</p>
      </Section>
    </>
  );
}
