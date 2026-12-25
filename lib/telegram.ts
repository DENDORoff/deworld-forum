/**
 * Telegram Login Widget: проверка подписи и имя бота.
 * https://core.telegram.org/widgets/login#checking-authorization
 */
import "server-only";

import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { cacheLife } from "next/cache";

/** Подписываются только эти поля; наши параметры (callbackUrl) в подпись не входят. */
const SIGNED_FIELDS = [
  "auth_date",
  "first_name",
  "id",
  "last_name",
  "photo_url",
  "username",
] as const;

const MAX_AGE_SECONDS = 10 * 60;

export interface TelegramProfile {
  id: string;
  name: string;
  username: string | null;
  image: string | null;
}

export function verifyTelegramLogin(
  params: Record<string, string | undefined>,
  botToken = process.env.AUTH_TELEGRAM_BOT_TOKEN,
  now = Date.now(),
): TelegramProfile | null {
  const hash = params.hash;
  if (!botToken || !hash || !/^[0-9a-f]{64}$/.test(hash)) return null;
  if (!params.id || !/^\d{1,20}$/.test(params.id)) return null;

  const dataCheckString = SIGNED_FIELDS.filter((field) => params[field] !== undefined)
    .map((field) => `${field}=${params[field]}`)
    .join("\n");
  const secret = createHash("sha256").update(botToken).digest();
  const expected = createHmac("sha256", secret).update(dataCheckString).digest();
  if (!timingSafeEqual(Buffer.from(hash, "hex"), expected)) return null;

  // Старую ссылку из истории браузера повторно использовать нельзя.
  const age = now / 1000 - Number(params.auth_date);
  if (!Number.isFinite(age) || age > MAX_AGE_SECONDS || age < -60) return null;

  const name = [params.first_name, params.last_name].filter(Boolean).join(" ").trim();
  return {
    id: params.id,
    name: (name || params.username || `Telegram ${params.id}`).slice(0, 80),
    username: params.username ?? null,
    image: params.photo_url?.startsWith("https://") ? params.photo_url : null,
  };
}

/** Имя бота для виджета: из env или из getMe, чтобы не хранить его в коде. */
export async function telegramBotUsername(): Promise<string | null> {
  "use cache";
  cacheLife("hours");

  const fromEnv = process.env.AUTH_TELEGRAM_BOT_USERNAME?.trim().replace(/^@/, "");
  if (fromEnv) return fromEnv;
  const token = process.env.AUTH_TELEGRAM_BOT_TOKEN;
  if (!token) return null;
  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/getMe`, {
      signal: AbortSignal.timeout(5000),
    });
    const data = (await res.json()) as { ok: boolean; result?: { username?: string } };
    return data.ok ? (data.result?.username ?? null) : null;
  } catch {
    // Текст ошибки fetch содержит URL с токеном, поэтому в лог его не пишем.
    console.error("[telegram] не удалось получить имя бота");
    return null;
  }
}
