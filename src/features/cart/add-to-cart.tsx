"use client";

import { useState } from "react";
import { donenessLevels } from "@/features/menu/types";
import type { Locale } from "@/i18n/config";
import { getDictionary } from "@/i18n/get-dictionary";
import { isShopEnabled } from "@/lib/supabase";
import { addToCart, useCart } from "./store";

type Props = { slug: string; locale: Locale; withDoneness?: boolean };

export function AddToCart({ slug, locale, withDoneness }: Props) {
  const t = getDictionary(locale);
  const [doneness, setDoneness] = useState("medium");
  const count = useCart().reduce((sum, line) => (line.slug === slug ? sum + line.qty : sum), 0);
  if (!isShopEnabled) return null;

  return (
    <div className="flex flex-wrap items-center gap-3">
      {withDoneness && (
        <label className="flex items-center gap-2 text-sm font-semibold">
          {t.dish.doneness}
          <select value={doneness} onChange={(event) => setDoneness(event.target.value)} className="min-h-11 rounded border border-current/30 bg-ivory px-3 text-espresso">
            {donenessLevels.map((level) => (
              <option key={level} value={level.toLowerCase().replace(" ", "_")}>
                {level}
              </option>
            ))}
          </select>
        </label>
      )}
      <button
        type="button"
        onClick={() => addToCart(slug, withDoneness ? doneness : undefined)}
        className="min-h-11 rounded bg-brass px-5 font-bold text-espresso hover:brightness-110"
      >
        {t.shop.add}
        {count > 0 && <span aria-live="polite"> · {count}</span>}
      </button>
    </div>
  );
}
