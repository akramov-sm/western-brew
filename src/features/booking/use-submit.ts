import { useRef, useState } from "react";
import type { Locale } from "@/i18n/config";
import { getDictionary } from "@/i18n/get-dictionary";
import { getSupabase } from "@/lib/supabase";

/** Вызов серверной функции с ключом: повторное нажатие не создаст дубль. */
export function useSubmit(locale: Locale, table: "reservations" | "pre_orders") {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [code, setCode] = useState("");
  const request = useRef({ body: "", key: "" });

  async function submit(name: "create_reservation" | "create_pre_order", params: Record<string, unknown>) {
    const body = JSON.stringify(params);
    if (request.current.body !== body) request.current = { body, key: crypto.randomUUID() };
    setBusy(true);
    setMessage("");
    const supabase = getSupabase();
    const { data: id, error } = await supabase.rpc(name, { ...params, p_key: request.current.key });
    if (error) {
      const t = getDictionary(locale);
      setMessage((t.booking.errors as Record<string, string>)[error.message] ?? t.shop.genericError);
    } else {
      const { data } = await supabase.from(table).select("code").eq("id", id).single();
      setCode(data?.code ?? "—");
    }
    setBusy(false);
  }

  return { busy, message, code, submit };
}
