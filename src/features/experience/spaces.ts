import type { Locale } from "@/i18n/config";

const names = {
  "dining-hall": { ru: "Главный зал", uz: "Asosiy zal", en: "Main hall" },
  window: { ru: "Столики у окна", uz: "Deraza yonidagi stollar", en: "Window seats" },
  bar: { ru: "Кофейный бар", uz: "Qahva bari", en: "Coffee bar" },
  private: { ru: "VIP-комната", uz: "VIP xona", en: "Private dining" },
  terrace: { ru: "Летняя терраса", uz: "Yozgi ayvon", en: "Summer terrace" },
  kitchen: { ru: "Открытая кухня", uz: "Ochiq oshxona", en: "Open kitchen" },
  "table-setting": { ru: "Детали сервировки", uz: "Dasturxon tafsilotlari", en: "Table setting" },
  "interior-detail": { ru: "Детали интерьера", uz: "Interyer tafsilotlari", en: "Interior details" },
  evening: { ru: "Вечер в ресторане", uz: "Restoranda oqshom", en: "Evening dining room" },
  entrance: { ru: "Вход в ресторан", uz: "Restoranga kirish", en: "Restaurant entrance" },
};

export const spaceIds = ["dining-hall", "window", "bar", "private", "terrace", "kitchen", "entrance", "evening", "table-setting", "interior-detail"] as const;
type SpaceId = (typeof spaceIds)[number];

export function experiencePhoto(id: SpaceId, locale: Locale) {
  return { src: `/images/experience/${id}.webp`, title: names[id][locale] };
}
