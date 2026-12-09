/**
 * WebAuthn аутентификация — шаг 1: генерация challenge.
 * Клиент вызывает navigator.credentials.get() с этими опциями.
 */
import { generateAuthenticationOptions } from "@simplewebauthn/server";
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

  const keys = await prisma.webauthnKey.findMany({
    where: { userId: session.user.id },
    select: { id: true, publicKey: true },
  });

  if (keys.length === 0) {
    return NextResponse.json({ error: "Нет зарегистрированных ключей" }, { status: 400 });
  }

  const options: any = await (generateAuthenticationOptions as any)({
    rpID: RP_ID,
    allowCredentials: keys.map((k) => ({
      id: k.id, // Using the internal key ID as credential ID for simplicity
      type: "public-key",
    })),
    userVerification: "preferred",
  });

  (await cookies()).set("webauthn_authentication_challenge", options.challenge, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 5 * 60,
  });

  return NextResponse.json(options);
}
