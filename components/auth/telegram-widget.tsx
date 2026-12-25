"use client";

import { useEffect, useRef } from "react";

/**
 * Кнопка Telegram. Скрипт виджета вставляет iframe рядом с собой, поэтому его
 * нужно создавать вручную: <script> из React при переходах не выполняется.
 */
export function TelegramWidget({ bot, callbackUrl }: { bot: string; callbackUrl: string }) {
  const container = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const node = container.current;
    if (!node) return;
    const authUrl = new URL("/api/auth/telegram/callback", window.location.origin);
    authUrl.searchParams.set("callbackUrl", callbackUrl);

    const script = document.createElement("script");
    script.async = true;
    script.src = "https://telegram.org/js/telegram-widget.js?22";
    script.dataset.telegramLogin = bot;
    script.dataset.size = "large";
    script.dataset.radius = "12";
    script.dataset.authUrl = authUrl.toString();
    node.replaceChildren(script);
    return () => node.replaceChildren();
  }, [bot, callbackUrl]);

  return <div ref={container} className="flex min-h-10 justify-center" />;
}
