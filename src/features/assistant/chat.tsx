"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { buttonClass, inputClass } from "@/features/account/fields";
import { AddToCart } from "@/features/cart/add-to-cart";
import type { Locale } from "@/i18n/config";
import { formatPrice } from "@/i18n/format";
import { getDictionary } from "@/i18n/get-dictionary";
import type { Suggestion, Turn } from "./gemini";

type Message = Turn & { suggestions?: Suggestion[] };

export function Chat({ locale }: { locale: Locale }) {
  const t = getDictionary(locale).assistant;
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function send(event: FormEvent) {
    event.preventDefault();
    const text = draft.trim();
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
    <div className="max-w-2xl">
      <ul aria-live="polite" className="space-y-4">
        {messages.map((message, index) => (
          <li key={index} className={message.role === "user" ? "ml-auto w-fit max-w-[85%] rounded-lg bg-espresso p-4 text-cream" : "max-w-[85%] rounded-lg bg-cream p-4"}>
            <p className="whitespace-pre-wrap">{message.text}</p>
            {message.suggestions?.map((item) => (
              <div key={item.slug} className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-walnut/20 pt-3">
                <Link href={`/${locale}/menu/${item.slug}`} className="font-bold underline">
                  {item.name} · {formatPrice(item.priceUzs, locale)}
                </Link>
                {!item.isPreOrder && !item.hasDoneness && <AddToCart slug={item.slug} locale={locale} />}
              </div>
            ))}
          </li>
        ))}
      </ul>
      {busy && <p className="mt-4 text-muted">{t.thinking}</p>}
      <p role="alert" className="mt-4 font-semibold text-walnut">{error}</p>
      <form onSubmit={send} className="mt-2 flex flex-wrap items-end gap-3">
        <label className="flex-1 font-semibold">
          {t.question}
          <input value={draft} onChange={(event) => setDraft(event.target.value)} maxLength={500} required className={inputClass} />
        </label>
        <button type="submit" disabled={busy} className={buttonClass}>{t.send}</button>
      </form>
      <p className="mt-4 text-sm text-muted">{t.note}</p>
    </div>
  );
}
