"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { buttonClass, inputClass } from "@/features/account/fields";
import { AddToCart } from "@/features/cart/add-to-cart";
import type { Locale } from "@/i18n/config";
import { formatMenuPrice } from "@/i18n/format";
import { getDictionary } from "@/i18n/get-dictionary";
import conceptPhotos from "../../../data/menu/concept-photos.json";
import type { Suggestion, Turn } from "./gemini";

type Message = Turn & { suggestions?: Suggestion[] };

const prompts = {
  ru: ["Подберите ужин на двоих", "Как забронировать столик?", "Что заказать на 300 000 сум?", "Расскажите о фирменном блюде", "Подберите кофе и десерт"],
  uz: ["Ikki kishilik kechki ovqat tanlang", "Stolni qanday band qilaman?", "300 000 soʻmga nima buyurtma bersam bo‘ladi?", "Maxsus taom haqida ayting", "Qahva va desert tanlang"],
  en: ["Plan dinner for two", "How do I book a table?", "What can I order for 300,000 UZS?", "Tell me about the signature dish", "Pair coffee with a dessert"],
};

export function Chat({ locale, compact = false }: { locale: Locale; compact?: boolean }) {
  const dictionary = getDictionary(locale);
  const t = dictionary.assistant;
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const scrollArea = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollArea.current) scrollArea.current.scrollTop = scrollArea.current.scrollHeight;
  }, [messages, busy, error]);

  async function send(question: string) {
    const text = question.trim();
    if (!text || busy) return;
    const next: Message[] = [...messages, { role: "user", text }];
    setMessages(next);
    setDraft("");
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ locale, turns: next.map(({ role, text: value }) => ({ role, text: value.slice(0, 2000) })) }),
      });
      if (!response.ok) throw new Error(String(response.status));
      const data = (await response.json()) as { reply: string; suggestions: Suggestion[] };
      setMessages([...next, { role: "assistant", text: data.reply, suggestions: data.suggestions }]);
    } catch (failure) {
      // Неотвеченный вопрос возвращается в поле, чтобы его можно было отправить снова.
      setMessages(messages);
      setDraft(text);
      setError(failure instanceof Error && failure.message === "429" ? t.limit : t.error);
    }
    setBusy(false);
  }

  return (
    <div className={compact ? "concierge-chat" : "max-w-2xl"}>
      <div ref={scrollArea} className={compact ? "concierge-scroll" : undefined}>
        {compact && messages.length === 0 && (
          <div className="mb-5">
            <p className="text-sm leading-relaxed text-muted">{t.lead}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              {prompts[locale].map((prompt) => (
                <button type="button" key={prompt} disabled={busy} onClick={() => void send(prompt)}
                  className="min-h-11 rounded-full border border-walnut/25 px-3 py-2 text-left text-xs font-semibold hover:bg-cream">
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        )}
        <ul aria-live="polite" className="space-y-4">
          {messages.map((message, index) => (
            <li key={index} className={message.role === "user" ? "ml-auto w-fit max-w-[85%] rounded-lg bg-espresso p-4 text-cream" : "max-w-[85%] rounded-lg bg-cream p-4"}>
              <p className="whitespace-pre-wrap wrap-anywhere">{message.text}</p>
              {message.suggestions?.map((item) => {
                const photo = (conceptPhotos as Record<string, string>)[item.slug];
                return (
                  <div key={item.slug} className="mt-3 border border-walnut/20 bg-ivory p-3">
                    {photo && <Image src={photo} alt={item.name} width={288} height={216}
                      sizes="(max-width: 480px) 65vw, 240px" className="mb-3 aspect-[4/3] w-full object-cover" />}
                    <Link href={`/${locale}/menu/${item.slug}`} className="inline-flex min-h-11 items-center text-sm font-bold underline">
                      {item.name} · {formatMenuPrice(item.priceUzs, locale, item.slug)}
                    </Link>
                    {item.isPreOrder && (
                      <Link href={`/${locale}/pre-order`} className="flex min-h-11 items-center text-sm font-bold underline">
                        {dictionary.booking.preOrderButton}
                      </Link>
                    )}
                    {!item.isPreOrder && !item.hasDoneness && <AddToCart slug={item.slug} locale={locale} />}
                  </div>
                );
              })}
            </li>
          ))}
        </ul>
        {busy && <p role="status" className="mt-4 text-muted">{t.thinking}</p>}
        <p role="alert" className="mt-4 font-semibold text-walnut">{error}</p>
      </div>
      <div className={compact ? "concierge-compose" : undefined}>
        <form onSubmit={(event) => {
          event.preventDefault();
          void send(draft);
        }} className="mt-2 flex flex-wrap items-end gap-3">
          <label className="min-w-32 flex-1 text-sm font-semibold">
            {t.question}
            <input value={draft} onChange={(event) => setDraft(event.target.value)} maxLength={500} required className={inputClass} />
          </label>
          <button type="submit" disabled={busy} className={buttonClass}>{t.send}</button>
        </form>
        {compact && (
          <Link href={`/${locale}/booking`} className="inline-flex min-h-11 items-center text-sm font-bold underline">
            {dictionary.nav.reserve}
          </Link>
        )}
        <p className={compact ? "text-xs leading-relaxed text-muted" : "mt-4 text-sm text-muted"}>{t.note}</p>
      </div>
    </div>
  );
}
