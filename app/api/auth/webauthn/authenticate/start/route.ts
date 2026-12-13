/**
 * WebAuthn вход — шаг 1: генерация challenge.
 *
 * Запрашиваем «обнаруживаемые» ключи (без allowCredentials): браузер сам
 * предложит сохранённый passkey для этого сайта. E-mail вводить не нужно.
 */
import { generateAuthenticationOptions } from "@simplewebauthn/server";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";

import {
  PASSKEY_CHALLENGE_COOKIE,
  PASSKEY_CHALLENGE_MAX_AGE,
  webauthnConfig,
} from "@/lib/webauthn";

export async function POST(): Promise<Response> {
  const { rpID } = webauthnConfig();

  const options = await generateAuthenticationOptions({
    rpID,
    userVerification: "preferred",
  });

  (await cookies()).set(PASSKEY_CHALLENGE_COOKIE, options.challenge, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: PASSKEY_CHALLENGE_MAX_AGE,
  });

  return NextResponse.json(options);
}
