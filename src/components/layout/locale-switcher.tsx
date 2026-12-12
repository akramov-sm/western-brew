"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { locales, type Locale } from "@/i18n/config";

export function LocaleSwitcher({ current, label }: { current: Locale; label: string }) {
  const rest = usePathname().split("/").slice(2).join("/");

  return (
    <nav aria-label={label} className="flex">
      {locales.map((locale) => (
        <Link
          key={locale}
          href={`/${locale}${rest ? `/${rest}` : ""}`}
          hrefLang={locale}
          lang={locale}
          aria-current={locale === current ? "true" : undefined}
          className="grid min-h-11 min-w-10 place-items-center text-sm font-semibold text-cream/70 hover:text-cream aria-[current=true]:text-brass"
        >
          {locale.toUpperCase()}
        </Link>
      ))}
    </nav>
  );
}
