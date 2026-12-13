/**
 * Общие настройки WebAuthn (passkeys) для серверных маршрутов и Auth.js.
 *
 * RP ID и origin берутся из адреса сайта: в production это de-world.net,
 * локально — localhost. Оба значения обязаны совпадать с тем, что видит
 * браузер, иначе проверка подписи не пройдёт.
 */
import "server-only";

import { siteUrl } from "@/lib/utils";

/** Cookie с challenge живёт 5 минут и используется один раз. */
export const PASSKEY_CHALLENGE_COOKIE = "webauthn_authentication_challenge";
export const PASSKEY_CHALLENGE_MAX_AGE = 5 * 60;

export function webauthnConfig(): { rpID: string; origin: string } {
  const url = new URL(siteUrl());
  return { rpID: url.hostname, origin: url.origin };
}
