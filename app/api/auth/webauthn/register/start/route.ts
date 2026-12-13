/**
 * WebAuthn регистрация — шаг 1: генерация challenge.
 * Клиент вызывает navigator.credentials.create() с этими опциями.
 */
import { generateRegistrationOptions } from "@simplewebauthn/server";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";

import { getServerSession } from "@/lib/server-auth";
import { prisma } from "@/lib/db";
import { webauthnConfig } from "@/lib/webauthn";

const RP_NAME = "DEWORLD Forum";
const CHALLENGE_COOKIE = "webauthn_registration_challenge";

export async function POST(): Promise<Response> {
  const session = await getServerSession();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Не авторизован" }, { status: 401 });
  }

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { id: true, name: true, username: true, email: true },
  });
  if (!user) {
    return NextResponse.json({ error: "Пользователь не найден" }, { status: 404 });
  }

  const existingKeys = await prisma.webauthnKey.findMany({
    where: { userId: user.id, credentialId: { not: null } },
    select: { credentialId: true },
  });
  if (existingKeys.length >= 10) {
    return NextResponse.json(
      { error: "Достигнут лимит ключей (10)" },
      { status: 400 },
    );
  }

  const { rpID } = webauthnConfig();
  const options = await generateRegistrationOptions({
    rpName: RP_NAME,
    rpID,
    userName: user.username ?? user.email ?? user.id,
    userDisplayName: user.name ?? user.username ?? "Пользователь DEWORLD",
    userID: new TextEncoder().encode(user.id),
    excludeCredentials: existingKeys
      .map((key) => key.credentialId)
      .filter((id): id is string => Boolean(id))
      .map((id) => ({ id })),
    authenticatorSelection: {
      residentKey: "preferred",
      userVerification: "preferred",
    },
  });

  (await cookies()).set(CHALLENGE_COOKIE, options.challenge, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 5 * 60,
  });

  return NextResponse.json(options);
}
