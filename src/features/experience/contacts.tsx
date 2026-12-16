import { Section } from "@/components/ui/section";
import { restaurantLocation as location } from "@/lib/restaurant";
import type { Locale } from "@/i18n/config";

const copy = {
  ru: { title: "Загляните к нам в Tashkent City", address: "Адрес", landmark: "Ориентир", hours: "Ежедневно", map: "Открыть ориентир в Яндекс Картах", mapTitle: "Карта района Tashkent City, ориентир Hilton Hotel" },
  uz: { title: "Tashkent City’da uchrashamiz", address: "Manzil", landmark: "Mo‘ljal", hours: "Har kuni", map: "Mo‘ljalni Yandex Xaritalarda ochish", mapTitle: "Tashkent City xaritasi, mo‘ljal Hilton Hotel" },
  en: { title: "Find us in Tashkent City", address: "Address", landmark: "Landmark", hours: "Open daily", map: "Open the landmark in Yandex Maps", mapTitle: "Map of Tashkent City, Hilton Hotel landmark" },
};

export function RestaurantContacts({ locale, standalone = false }: { locale: Locale; standalone?: boolean }) {
  const t = copy[locale];
  const Title = standalone ? "h1" : "h2";

  return (
    <Section id="contacts" tone="dark">
      <Title className={`contact-title ${standalone ? "mt-8" : ""}`}>{t.title}</Title>
      <div className="mt-8 grid border border-brass/40 md:mt-12 md:grid-cols-[0.85fr_1.15fr]">
        <div className="grid content-center gap-7 px-6 py-9 sm:px-10">
          <dl className="space-y-6">
            <div><dt className="contact-label">{t.address}</dt><dd className="contact-value">{location.address}</dd></div>
            <div><dt className="contact-label">{t.landmark}</dt><dd className="contact-value">{location.landmark}</dd></div>
            <div><dt className="contact-label">{t.hours}</dt><dd className="contact-value tabular-nums">{location.hours}</dd></div>
          </dl>
          <a href={location.mapUrl} target="_blank" rel="noopener noreferrer"
            className="inline-flex min-h-12 w-fit items-center gap-2 border border-brass px-4 py-2 text-sm font-bold hover:bg-walnut">
            {t.map} <span aria-hidden="true">↗</span>
          </a>
        </div>
        <iframe src={location.mapWidget} title={t.mapTitle} loading={standalone ? "eager" : "lazy"} referrerPolicy="strict-origin-when-cross-origin"
          className="min-h-80 w-full border-0 bg-cream md:min-h-96" />
      </div>
    </Section>
  );
}
