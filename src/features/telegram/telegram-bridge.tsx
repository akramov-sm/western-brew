"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { getSupabase, isShopEnabled } from "@/lib/supabase";

type WebApp = {
  initData: string;
  ready: () => void;
  expand: () => void;
  BackButton: { show: () => void; hide: () => void; onClick: (run: () => void) => void; offClick: (run: () => void) => void };
};

declare global {
  interface Window {
    Telegram?: { WebApp?: WebApp };
  }
}

async function signIn(initData: string) {
  if (!isShopEnabled) return;
  const supabase = getSupabase();
  if ((await supabase.auth.getSession()).data.session) return;
  const response = await fetch("/api/telegram/auth", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ initData }),
  });
  if (!response.ok) return; // остаётся обычный вход по email
  const { tokenHash } = (await response.json()) as { tokenHash: string };
  await supabase.auth.verifyOtp({ token_hash: tokenHash, type: "email" });
}

/** Работает только внутри Telegram; обычным посетителям скрипт Telegram не загружается. */
export function TelegramBridge() {
  const [app, setApp] = useState<WebApp>();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!window.location.hash.includes("tgWebAppData")) return;
    const script = document.createElement("script");
    script.src = "https://telegram.org/js/telegram-web-app.js";
    script.onload = () => {
      const webApp = window.Telegram?.WebApp;
      if (!webApp?.initData) return;
      webApp.ready();
      webApp.expand();
      setApp(webApp);
      void signIn(webApp.initData);
    };
    document.head.append(script);
  }, []);

  useEffect(() => {
    if (!app) return;
    const back = () => router.back();
    if (/^\/[a-z]{2}$/.test(pathname)) app.BackButton.hide();
    else app.BackButton.show();
    app.BackButton.onClick(back);
    return () => app.BackButton.offClick(back);
  }, [app, pathname, router]);

  return null;
}
