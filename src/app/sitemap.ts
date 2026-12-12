import type { MetadataRoute } from "next";
import { getMenu } from "@/features/menu/menu-source";
import { locales } from "@/i18n/config";
import { siteUrl } from "@/lib/site-url";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const dishes = (await getMenu("en")).map(({ slug }) => `/menu/${slug}`);
  const pages = ["", "/menu", "/about", "/contacts", "/booking", "/pre-order", "/assistant", ...dishes];
  return locales.flatMap((locale) => pages.map((page) => ({ url: `${siteUrl}/${locale}${page}` })));
}
