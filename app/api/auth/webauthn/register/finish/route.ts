/**
 * WebAuthn регистрация — шаг 2: проверка attestation и сохранение ключа.
 */
import { verifyRegistrationResponse } from "@simplewebauthn/server";
import type { RegistrationResponseJSON } from "@simplewebauthn/server";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";

import { getServerSession } from "@/lib/server-auth";
import { prisma } from "@/lib/db";
import { webauthnConfig } from "@/lib/webauthn";

const CHALLENGE_COOKIE = "webauthn_registration_challenge";

export async function POST(req: Request): Promise<Response> {
  const session = await getServerSession();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Не авторизован" }, { status: 401 });
  }

  const challenge = (await cookies()).get(CHALLENGE_COOKIE)?.value;
  if (!challenge) {
    return NextResponse.json({ error: "Challenge не найден" }, { status: 400 });
  }

  let response: RegistrationResponseJSON;
  try {
    response = (await req.json()) as RegistrationResponseJSON;
  } catch {
    return NextResponse.json({ error: "Некорректный запрос" }, { status: 400 });
  }
  if (!response?.id || !response?.response) {
    return NextResponse.json({ error: "Некорректный запрос" }, { status: 400 });
  }

  const { rpID, origin } = webauthnConfig();

  let verification;
  try {
    verification = await verifyRegistrationResponse({
      response,
      expectedChallenge: challenge,
      expectedOrigin: origin,
      expectedRPID: rpID,
      requireUserVerification: false,
    });
  } catch (error) {
    console.error("[webauthn] регистрация не прошла проверку", error);
    return NextResponse.json({ error: "Проверка не удалась" }, { status: 400 });
  }

  if (!verification.verified || !verification.registrationInfo) {
    return NextResponse.json({ error: "Проверка не удалась" }, { status: 400 });
  }

  const { credential } = verification.registrationInfo;

  const duplicate = await prisma.webauthnKey.findUnique({
    where: { credentialId: credential.id },
    select: { id: true },
  });
  if (duplicate) {
    return NextResponse.json({ error: "Этот ключ уже добавлен" }, { status: 409 });
  }

  // Очищаем challenge cookie
  (await cookies()).set(CHALLENGE_COOKIE, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });

  await prisma.webauthnKey.create({
    data: {
      userId: session.user.id,
      name: `Ключ ${new Date().toLocaleDateString("ru-RU")}`,
      credentialId: credential.id,
      publicKey: Buffer.from(credential.publicKey).toString("base64url"),
      counter: credential.counter,
    },
  });

  return NextResponse.json({ success: true });
}
