import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

export const isShopEnabled = Boolean(url && key);

let client: SupabaseClient | undefined;

// Клиент браузера. Права доступа проверяет база (RLS и серверные функции).
export function getSupabase() {
  if (!url || !key) throw new Error("Supabase is not configured");
  client ??= createClient(url, key);
  return client;
}
