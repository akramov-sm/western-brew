import Link from "next/link";
import { containerClass } from "@/components/ui/section";
import type { Locale } from "@/i18n/config";
import { getDictionary } from "@/i18n/get-dictionary";
import { restaurantLocation } from "@/lib/restaurant";

export function Footer({ locale }: { locale: Locale }) {
  const t = getDictionary(locale);
  const links = [
    { href: "menu", label: t.nav.menu },
    { href: "booking", label: t.nav.reserve },
    { href: "contacts", label: t.nav.contacts },
    { href: "assistant", label: t.assistant.nav },
  ];

  return (
    <footer className="border-t border-brass/40 bg-espresso pb-24 pt-12 text-cream sm:pt-16">
      <div className={containerClass}>
        <div className="flex flex-wrap items-start justify-between gap-6 border-b border-cream/20 pb-8">
          <div>
            <Link href={`/${locale}`} className="font-extrabold tracking-[0.13em]">WESTERN BREW</Link>
            <Link href={`/${locale}/contacts`} className="mt-2 block text-sm text-cream/80 hover:text-cream">
              {restaurantLocation.address} · <span className="whitespace-nowrap">{restaurantLocation.hours}</span>
            </Link>
          </div>
          <nav className="flex flex-wrap gap-x-6 gap-y-2">
            {links.map(({ href, label }) => (
              <Link key={href} href={`/${locale}/${href}`} className="flex min-h-11 items-center text-sm hover:text-brass">{label}</Link>
            ))}
          </nav>
        </div>
        <p className="mt-6 text-sm text-cream/75">{t.footer.note}</p>
      </div>
    </footer>
  );
}
