import { NextResponse, type NextRequest } from "next/server";
import { isHiddenPublicMenuItem } from "@/features/menu/public-selection";
import { defaultLocale, isLocale, locales } from "@/i18n/config";

function preferredLocale(header: string | null) {
  const tags = header?.split(",").map((part) => part.trim().slice(0, 2).toLowerCase()) ?? [];
  return tags.find(isLocale) ?? defaultLocale;
}

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const [, locale = "", section, slug = "", ...tail] = pathname.split("/");
  if (isLocale(locale) && section === "menu" && tail.length === 0 && isHiddenPublicMenuItem(slug)) {
    const destination = request.nextUrl.clone();
    destination.pathname = `/${locale}/menu`;
    destination.search = "";
    return NextResponse.redirect(destination);
  }
  if (locales.some((locale) => pathname === `/${locale}` || pathname.startsWith(`/${locale}/`))) return;

  const url = request.nextUrl.clone();
  url.pathname = `/${preferredLocale(request.headers.get("accept-language"))}${pathname === "/" ? "" : pathname}`;
  return NextResponse.redirect(url);
}

export const config = { matcher: ["/((?!_next|api|.*\\..*).*)"] };
