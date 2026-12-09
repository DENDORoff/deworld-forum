/**
 * WebAuthn регистрация — шаг 2: проверка attestation и сохранение ключа.
 */
import { verifyRegistrationResponse } from "@simplewebauthn/server";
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
  const challenge = (await cookies()).get("webauthn_registration_challenge")?.value;

  if (!challenge) {
    return NextResponse.json({ error: "Challenge не найден" }, { status: 400 });
  }

  const verification: any = await (verifyRegistrationResponse as any)({
    credential: body,
    expectedChallenge: challenge,
    expectedOrigin: ORIGIN,
    expectedRPID: RP_ID,
    requireUserVerification: false,
  });

  if (!verification || !verification.registrationInfo) {
    return NextResponse.json({ error: "Проверка не удалась" }, { status: 400 });
  }

  const { publicKey, counter } = verification.registrationInfo;

  // Очищаем challenge cookie
  (await cookies()).set("webauthn_registration_challenge", "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });

  // Сохраняем ключ
  const keyName = `Ключ ${new Date().toLocaleDateString("ru-RU")}`;
  await prisma.webauthnKey.create({
    data: {
      userId: session.user.id,
      name: keyName,
      publicKey: Buffer.from(publicKey).toString("base64"),
      counter: typeof counter === "number" ? counter : 0,
    },
  });

  return NextResponse.json({ success: true });
}
