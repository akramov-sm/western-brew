import { inputClass } from "@/features/account/fields";
import type { Locale } from "@/i18n/config";
import { getDictionary } from "@/i18n/get-dictionary";

export function ContactFields({ locale }: { locale: Locale }) {
  const t = getDictionary(locale).shop;
  return (
    <>
      <label className="block font-semibold">
        {t.name}
        <input name="name" autoComplete="name" required maxLength={80} className={inputClass} />
      </label>
      <label className="block font-semibold">
        {t.phone}
        <input name="phone" type="tel" autoComplete="tel" required maxLength={30} className={inputClass} />
      </label>
      <label className="block font-semibold">
        {t.comment}
        <input name="comment" maxLength={500} className={inputClass} />
      </label>
    </>
  );
}
