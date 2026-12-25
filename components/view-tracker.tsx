"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

/** Сообщает серверу об открытой странице; дубли отсекает сервер. */
export function ViewTracker() {
  const pathname = usePathname();

  useEffect(() => {
    if (pathname.startsWith("/admin")) return;
    // Задержка отсекает случайные переходы и двойной вызов эффекта в dev.
    const timer = window.setTimeout(() => {
      void fetch("/api/views", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ path: pathname }),
        keepalive: true,
      })
        .then(() => window.dispatchEvent(new Event("dw:view")))
        .catch(() => {});
    }, 1200);
    return () => window.clearTimeout(timer);
  }, [pathname]);

  return null;
}
