import { useEffect, useState } from "react";
import { getSupabase } from "@/lib/supabase";

/** Роли только для интерфейса: доступ к данным проверяет база. */
export function useRoles(userId?: string) {
  const [state, setState] = useState<{ userId: string; roles: string[] }>();

  useEffect(() => {
    if (!userId) return;
    void getSupabase()
      .from("roles")
      .select("role")
      .eq("user_id", userId)
      .then(({ data }) => setState({ userId, roles: (data ?? []).map((row) => row.role as string) }));
  }, [userId]);

  return userId && state?.userId === userId ? state.roles : undefined;
}
