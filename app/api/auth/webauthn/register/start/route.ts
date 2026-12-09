/**
 * WebAuthn регистрация — шаг 1: генерация challenge.
 * Клиент вызывает navigator.credentials.create() с этими опциями.
 */
import { generateRegistrationOptions } from "@simplewebauthn/server";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";

import { getServerSession } from "@/lib/server-auth";
import { prisma } from "@/lib/db";

const RP_ID = process.env.NEXT_PUBLIC_SITE_URL
  ? new URL(process.env.NEXT_PUBLIC_SITE_URL).hostname
  : "localhost";
const RP_NAME = "DEWORLD Forum";
const ORIGIN = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

export async function POST(): Promise<Response> {
  const session = await getServerSession();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Не авторизован" }, { status: 401 });
  }

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { id: true, name: true, email: true },
  });
  if (!user) {
    return NextResponse.json({ error: "Пользователь не найден" }, { status: 404 });
  }

  // Проверяем лимит ключей
  const existingKeys = await prisma.webauthnKey.count({
    where: { userId: user.id },
  });
  if (existingKeys >= 10) {
    return NextResponse.json(
      { error: "Достигнут лимит ключей (10)" },
      { status: 400 },
    );
  }

  const options: any = await (generateRegistrationOptions as any)({
    rpName: RP_NAME,
    rpID: RP_ID,
    user: {
      id: user.id,
      name: user.name ?? user.email ?? "Пользователь",
      displayName: user.name ?? user.email ?? "Пользователь",
    },
    authenticatorSelection: {
      residentKey: "preferred",
      requireResidentKey: false,
      userVerification: "preferred",
    },
    supportedAlgorithmIDs: [-7, -257], // ES256, RS256
  });

  // Сохраняем challenge в cookie на 5 минут
  (await cookies()).set("webauthn_registration_challenge", options.challenge, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 5 * 60,
  });

  return NextResponse.json(options);
}
