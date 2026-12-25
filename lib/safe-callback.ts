/** Адрес возврата после входа: только путь внутри сайта, иначе открытый редирект. */
export function safeCallbackUrl(raw: unknown, fallback = "/forum"): string {
  if (typeof raw !== "string") return fallback;
  if (!raw.startsWith("/") || raw.startsWith("//") || /[\\\r\n\t]/.test(raw)) return fallback;
  return raw.slice(0, 256);
}
