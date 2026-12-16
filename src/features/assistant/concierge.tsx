"use client";

import { useRef } from "react";
import type { Locale } from "@/i18n/config";
import { Chat } from "./chat";

const labels = {
  ru: { title: "AI-консьерж", close: "Закрыть чат", open: "Открыть чат с AI-консьержем" },
  uz: { title: "AI-konsyerj", close: "Chatni yopish", open: "AI-konsyerj bilan chatni ochish" },
  en: { title: "AI Concierge", close: "Close chat", open: "Open AI Concierge chat" },
};

export function Concierge({ locale }: { locale: Locale }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const t = labels[locale];

  return (
    <>
      <button type="button" className="concierge-launcher" aria-label={t.open} aria-haspopup="dialog"
        onClick={() => dialog.current?.showModal()}>
        <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
          <path d="M8 19 4 21v-5a8 8 0 0 1-1-4c0-4.4 4-8 9-8s9 3.6 9 8-4 8-9 8c-1.4 0-2.8-.3-4-1Z" />
          <path d="M8 12h8m-4-4v8" />
        </svg>
        <span>{t.title}</span>
      </button>
      <dialog ref={dialog} className="concierge-dialog" aria-labelledby="concierge-title"
        onClick={(event) => {
          if (event.target === event.currentTarget || (event.target instanceof Element && event.target.closest("a"))) {
            event.currentTarget.close();
          }
        }}>
        <div className="concierge-panel">
          <header className="flex items-center justify-between gap-3 border-b border-cream/15 bg-espresso px-5 py-3 text-cream">
            <div>
              <p className="text-[0.6rem] font-bold tracking-[0.24em] text-brass">WESTERN BREW</p>
              <h2 id="concierge-title" className="mt-1 text-lg font-bold">{t.title}</h2>
            </div>
            <button type="button" className="grid size-11 shrink-0 place-items-center rounded-full border border-cream/25 text-2xl"
              aria-label={t.close} onClick={() => dialog.current?.close()}>×</button>
          </header>
          <Chat locale={locale} compact />
        </div>
      </dialog>
    </>
  );
}
