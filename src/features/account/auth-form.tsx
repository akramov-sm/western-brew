"use client";

import { useState, type FormEvent } from "react";
import type { Locale } from "@/i18n/config";
import { getDictionary } from "@/i18n/get-dictionary";
import { getSupabase } from "@/lib/supabase";
import { buttonClass, inputClass } from "./fields";

export function AuthForm({ locale }: { locale: Locale }) {
  const t = getDictionary(locale).shop;
  const [isNew, setIsNew] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const credentials = { email: String(form.get("email")), password: String(form.get("password")) };
    setBusy(true);
    setMessage("");
    const { auth } = getSupabase();
    const { data, error } = isNew ? await auth.signUp(credentials) : await auth.signInWithPassword(credentials);
    setBusy(false);
    if (error) setMessage((t.authErrors as Record<string, string>)[error.code ?? ""] ?? t.genericError);
    else if (isNew && !data.session) setMessage(t.confirmEmail);
  }

  return (
    <form onSubmit={submit} className="max-w-sm space-y-4">
      <h2 className="text-2xl font-bold">{isNew ? t.signUp : t.signIn}</h2>
      <label className="block font-semibold">
        Email
        <input name="email" type="email" autoComplete="email" required className={inputClass} />
      </label>
      <label className="block font-semibold">
        {t.password}
        <input name="password" type="password" autoComplete={isNew ? "new-password" : "current-password"} minLength={8} required className={inputClass} />
      </label>
      <p role="status" className="text-sm font-semibold text-walnut">{message}</p>
      <button type="submit" disabled={busy} className={buttonClass}>
        {isNew ? t.signUp : t.signIn}
      </button>
      <button type="button" onClick={() => { setIsNew(!isNew); setMessage(""); }} className="block min-h-11 underline">
        {isNew ? t.haveAccount : t.noAccount}
      </button>
    </form>
  );
}
