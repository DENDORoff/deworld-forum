import "server-only";

import { headers } from "next/headers";

const isWorkers =
  typeof navigator !== "undefined" && navigator.userAgent === "Cloudflare-Workers";

/**
 * IP клиента. На Cloudflare доверяем только cf-connecting-ip: первый элемент
 * x-forwarded-for там присылает сам клиент, и подменой заголовка можно было бы
 * обойти лимиты входа.
 */
export function ipFromHeaders(h: Headers): string | null {
  if (isWorkers) return h.get("cf-connecting-ip");
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip");
}

export async function clientIp(): Promise<string | null> {
  return ipFromHeaders(await headers());
}
