import photoCredits from "../../../data/menu/photo-credits.json";
import type { Locale } from "@/i18n/config";
import type { MenuItem } from "./types";

type Credit = { author: string; source: string; license: string; licenseUrl: string };

const labels = {
  ru: { photo: "Фото", changes: "Кадрирование и конвертация в WebP" },
  uz: { photo: "Surat", changes: "Kadrlandi va WebP formatiga o‘tkazildi" },
  en: { photo: "Photo", changes: "Cropped and converted to WebP" },
};

export function PhotoCredit({ item, locale }: { item: MenuItem; locale: Locale }) {
  const credit = (photoCredits as Record<string, Credit>)[item.slug];
  if (!credit || item.image !== `/images/menu/${item.slug}.webp`) return null;

  return (
    <p className="mt-2 text-xs leading-relaxed text-cream/80">
      {labels[locale].photo} <a className="underline" href={credit.source}>{credit.author}</a>
      {" · "}<a className="underline" href={credit.licenseUrl}>{credit.license}</a>
      {" · "}{labels[locale].changes}
    </p>
  );
}
