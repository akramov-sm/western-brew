import { getCategories, getMenu } from "@/features/menu/menu-source";
import type { Locale } from "@/i18n/config";
import { isSoldByKilogram } from "@/i18n/format";
import { restaurantLocation } from "@/lib/restaurant";

// Только серверный код: ключ AI_API_KEY не попадает в браузер.
// Инструменты только читают данные. Заказ и бронь гость подтверждает сам на сайте.

export type Turn = { role: "user" | "assistant"; text: string };
export type Suggestion = { slug: string; name: string; priceUzs: number; hasDoneness: boolean; isPreOrder: boolean };

type Call = { id?: string; name: string; args?: Record<string, unknown> };
type Part = { text?: string; thought?: boolean; functionCall?: Call };
type Content = { role: string; parts: unknown[] };

const declarations = [
  {
    name: "search_menu",
    description: "Поиск по настоящему меню ресторана. Возвращает блюда с составом и ценой в сумах.",
    parameters: {
      type: "OBJECT",
      properties: {
        query: { type: "STRING", description: "Слово из названия или состава на языке гостя, одно слово" },
        exclude: { type: "STRING", description: "Ингредиент, которого не должно быть в составе" },
        category: { type: "STRING", description: "Код категории" },
        max_price: { type: "NUMBER" },
      },
    },
  },
];

const languages: Record<Locale, string> = { ru: "русский", uz: "o‘zbek", en: "English" };

export async function askAssistant(locale: Locale, turns: Turn[], key: string, model: string) {
  const [menu, categories] = await Promise.all([getMenu(locale), getCategories(locale)]);
  const system = [
    "Ты помощник гостя ресторана WESTERN BREW в Ташкенте. Помогаешь с меню, бронью, предзаказом, заказом и информацией о посещении.",
    `Отвечай коротко, простым текстом без разметки. Язык по умолчанию: ${languages[locale]}; отвечай на языке гостя.`,
    "Блюда, состав и цены бери только из search_menu. Ничего не придумывай.",
    "Названия блюд пиши точно как в поле name, без перевода: по ним сайт показывает гостю карточки.",
    `Адрес: ${restaurantLocation.address}; ориентир: ${restaurantLocation.landmark}; часы: ежедневно ${restaurantLocation.hours}. Точный номер дома и телефон ресторана не указаны.`,
    "Аллергены и калории не подтверждены; при аллергии советуй уточнить состав у персонала.",
    "Всегда называй единицу цены для бараньей шеи: цена в UZS за килограмм. В форме предзаказа указывают вес целыми килограммами.",
    "Ты не оформляешь и не отменяешь заказы и брони и не меняешь цены. Для брони есть страница «Бронирование», для бараньей шеи — «Предзаказ» (минимум за 6 часов).",
    `Коды категорий: ${categories.map((c) => `${c.slug} (${c.name})`).join(", ")}.`,
  ].join("\n");

  const contents: Content[] = turns.map((turn) => ({ role: turn.role === "user" ? "user" : "model", parts: [{ text: turn.text }] }));
  const text = (value: unknown) => (typeof value === "string" ? value.toLowerCase() : "");

  function run(call: Call) {
    const args = call.args ?? {};
    if (call.name === "search_menu") {
      const found = menu.filter((item) => {
        const haystack = `${item.name} ${item.ingredients}`.toLowerCase();
        return (
          haystack.includes(text(args.query)) &&
          (!text(args.exclude) || !haystack.includes(text(args.exclude))) &&
          (!args.category || item.category === args.category) &&
          (typeof args.max_price !== "number" || item.priceUzs <= args.max_price)
        );
      });
      return {
        total: found.length,
        items: found.slice(0, 20).map(({ slug, name, ingredients, priceUzs, size }) => ({
          slug, name, ingredients, priceUzs, size, priceUnit: isSoldByKilogram(slug) ? "kg" : "item",
        })),
      };
    }
    return { error: "unknown_function" };
  }

  // Карточки строятся из названий в ответе и только по настоящему меню.
  function mentioned(reply: string): Suggestion[] {
    const lower = reply.toLowerCase();
    return menu
      .filter((item) => lower.includes(item.name.toLowerCase()))
      .slice(0, 4)
      .map(({ slug, name, priceUzs, hasDoneness, isPreOrder }) => ({ slug, name, priceUzs, hasDoneness, isPreOrder }));
  }

  // Ограниченное число шагов, чтобы запрос не зациклился и не расходовал лимит.
  for (let step = 0; step < 5; step += 1) {
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: system }] },
        contents,
        tools: [{ functionDeclarations: declarations }],
      }),
      signal: AbortSignal.timeout(30_000),
    });
    if (!response.ok) throw new Error(`gemini_${response.status}`);
    const data = (await response.json()) as { candidates?: { content?: { parts?: Part[] } }[] };
    const content = data.candidates?.[0]?.content;
    const parts = content?.parts ?? [];
    const calls = parts.flatMap((part) => (part.functionCall ? [part.functionCall] : []));
    if (calls.length === 0) {
      const reply = parts.filter((part) => !part.thought).map((part) => part.text ?? "").join("").trim();
      if (!reply) throw new Error("gemini_empty");
      return { reply, suggestions: mentioned(reply) };
    }
    // Ответ модели возвращается как есть: в нём подписи рассуждений для следующего шага.
    contents.push(content as Content);
    contents.push({
      role: "user",
      parts: calls.map((call) => ({ functionResponse: { id: call.id, name: call.name, response: run(call) } })),
    });
  }
  throw new Error("gemini_too_many_steps");
}
