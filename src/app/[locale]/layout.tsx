import type { Metadata, Viewport } from "next";
import { Manrope } from "next/font/google";
import { notFound } from "next/navigation";
import { Footer } from "@/components/layout/footer";
import { Header } from "@/components/layout/header";
import { Concierge } from "@/features/assistant/concierge";
import { CartButton } from "@/features/cart/cart-button";
import { TelegramBridge } from "@/features/telegram/telegram-bridge";
import { isLocale, locales } from "@/i18n/config";
import { getDictionary } from "@/i18n/get-dictionary";
import "../globals.css";

const manrope = Manrope({ subsets: ["latin", "latin-ext", "cyrillic"], variable: "--font-manrope" });

export const dynamicParams = false;
export const generateStaticParams = () => locales.map((locale) => ({ locale }));
export const viewport: Viewport = { themeColor: "#211a16" };

export async function generateMetadata({ params }: LayoutProps<"/[locale]">): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  return getDictionary(locale).meta;
}

export default async function LocaleLayout({ children, params }: LayoutProps<"/[locale]">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = getDictionary(locale);
  const links = [
    { href: `/${locale}/menu`, label: t.nav.menu },
    { href: `/${locale}/about`, label: t.nav.about },
    { href: `/${locale}/booking`, label: t.nav.reserve },
    { href: `/${locale}/contacts`, label: t.nav.contacts },
    { href: `/${locale}/assistant`, label: t.assistant.nav },
    { href: `/${locale}/cart`, label: t.shop.cart },
    { href: `/${locale}/account`, label: t.shop.account },
  ];

  return (
    <html lang={locale} className={manrope.variable} data-scroll-behavior="smooth">
      <body className="font-sans antialiased">
        <a href="#content" className="sr-only z-header focus:not-sr-only focus:fixed focus:left-4 focus:top-20 focus:bg-ivory focus:p-3">
          {t.nav.skip}
        </a>
        <Header locale={locale} links={links} labels={t.nav} />
        <main id="content">{children}</main>
        <Footer note={t.footer.note} />
        <CartButton locale={locale} />
        <Concierge locale={locale} />
        <TelegramBridge />
      </body>
    </html>
  );
}
