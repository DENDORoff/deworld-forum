/**
 * WebAuthn аутентификация — шаг 2: проверка assertion и создание сессии.
 */
import { verifyAuthenticationResponse } from "@simplewebauthn/server";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";

import { getServerSession } from "@/lib/server-auth";
import { prisma } from "@/lib/db";

const RP_ID = process.env.NEXT_PUBLIC_SITE_URL
  ? new URL(process.env.NEXT_PUBLIC_SITE_URL).hostname
  : "localhost";
const ORIGIN = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

export async function POST(req: Request): Promise<Response> {
  const session = await getServerSession();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Не авторизован" }, { status: 401 });
  }

  const body: any = await req.json();
  const challenge = (await cookies()).get("webauthn_authentication_challenge")?.value;

  if (!challenge) {
    return NextResponse.json({ error: "Challenge не найден" }, { status: 400 });
  }

  const keys = await prisma.webauthnKey.findMany({
    where: { userId: session.user.id },
  });

  const verification: any = await (verifyAuthenticationResponse as any)({
    credential: body,
    expectedChallenge: challenge,
    expectedOrigin: ORIGIN,
    expectedRPID: RP_ID,
    authenticator: {
      credentialPublicKey: Buffer.from(keys[0]?.publicKey ?? "", "base64"),
      credentialID: Buffer.from(keys[0]?.id ?? "", "base64"),
      counter: keys[0]?.counter ?? 0,
    },
    requireUserVerification: false,
  });

  if (!verification || !verification.authenticationInfo) {
    return NextResponse.json({ error: "Проверка не удалась" }, { status: 400 });
  }

  // Обновляем счётчик и время использования
  await prisma.webauthnKey.update({
    where: { id: keys[0]!.id },
    data: {
      counter: verification.authenticationInfo.newCounter,
      lastUsedAt: new Date(),
    },
  });

  // Очищаем challenge cookie
  (await cookies()).set("webauthn_authentication_challenge", "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });

  return NextResponse.json({ success: true });
}
