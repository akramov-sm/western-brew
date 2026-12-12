import type { Session } from "@supabase/supabase-js";
import { useEffect, useState } from "react";
import { getSupabase, isShopEnabled } from "@/lib/supabase";

/** undefined — сессия ещё загружается, null — гость. */
export function useSession() {
  const [session, setSession] = useState<Session | null | undefined>(isShopEnabled ? undefined : null);

  useEffect(() => {
    if (!isShopEnabled) return;
    const { data } = getSupabase().auth.onAuthStateChange((_event, next) => setSession(next));
    return () => data.subscription.unsubscribe();
  }, []);

  return session;
}
