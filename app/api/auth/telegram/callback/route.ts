/**
 * Callback от Telegram Login Widget.
 *
 * Проверяет хеш авторизации (HMAC-SHA256 с ключом SHA256(bot_token)),
 * находит или создаёт пользователя по Telegram ID, устанавливает
 * NextAuth JWT-сессию и редиректит на форум.
 */
import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";

import { prisma } from "@/lib/db";
import { siteUrl } from "@/lib/utils";

function base64url(obj: unknown): string {
  return Buffer.from(JSON.stringify(obj))
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

function signJwt(payload: Record<string, unknown>, secret: string): string {
  const header = base64url({ alg: "HS256", typ: "JWT" });
  const body = base64url({
    ...payload,
    iat: Math.floor(Date.now() / 1000),
    exp: Math.floor(Date.now() / 1000) + 30 * 24 * 60 * 60,
  });
  const signingInput = `${header}.${body}`;
  const signature = createHmac("sha256", secret)
    .update(signingInput)
    .digest("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
  return `${signingInput}.${signature}`;
}

export async function GET(request: Request): Promise<Response> {
  const url = new URL(request.url);
  const hash = url.searchParams.get("hash");
  if (!hash) {
    return NextResponse.json({ error: "Missing hash" }, { status: 400 });
  }

  // Собираем данные для проверки хеша: все параметры кроме hash, отсортированные.
  const params: Record<string, string> = {};
  for (const [key, value] of url.searchParams.entries()) {
    if (key !== "hash") params[key] = value;
  }
  const dataCheckString = Object.keys(params)
    .sort()
    .map((key) => `${key}=${params[key]}`)
    .join("\n");

  // Ключ для HMAC: SHA256(bot_token)
  const botToken = process.env.AUTH_TELEGRAM_BOT_TOKEN;
  if (!botToken) {
    return NextResponse.json({ error: "Telegram not configured" }, { status: 500 });
  }
  const secretKey = createHmac("sha256", botToken).digest();
  const calculatedHash = createHmac("sha256", secretKey)
    .update(dataCheckString)
    .digest("hex");

  if (!timingSafeEqual(Buffer.from(hash), Buffer.from(calculatedHash))) {
    return NextResponse.json({ error: "Invalid hash" }, { status: 401 });
  }

  const telegramId = params.id;
  const firstName = params.first_name ?? "";
  const username = params.username ?? `tg_${telegramId}`;
  const photoUrl = params.photo_url ?? null;

  if (!telegramId) {
    return NextResponse.json({ error: "Missing user id" }, { status: 400 });
  }

  // Находим или создаём пользователя.
  let user = await prisma.user.findFirst({
    where: {
      accounts: {
        some: { provider: "telegram", providerAccountId: telegramId },
      },
    },
    select: { id: true, email: true, username: true, role: true },
  });

  if (!user) {
    const safeUsername = username
      .replace(/[^a-z0-9_]/gi, "_")
      .toLowerCase()
      .slice(0, 24) || `tg_${telegramId}`;
    user = await prisma.user.create({
      data: {
        email: `${telegramId}@telegram.deworld.net`,
        username: safeUsername,
        name: firstName || `Telegram ${telegramId}`,
        image: photoUrl ?? null,
        role: "USER",
        accounts: {
          create: {
            provider: "telegram",
            providerAccountId: telegramId,
            type: "oauth",
          },
        },
      },
      select: { id: true, email: true, username: true, role: true },
    });
  }

  // Создаём NextAuth JWT-сессию.
  const token = signJwt(
    {
      id: user.id,
      role: user.role,
      username: user.username,
      email: user.email,
      roleFetchedAt: 0,
    },
    process.env.AUTH_SECRET!,
  );

  (await cookies()).set("next-auth.session-token", token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 30 * 24 * 60 * 60,
  });

  const callbackUrl = url.searchParams.get("callbackUrl") || "/forum";
  return NextResponse.redirect(new URL(callbackUrl, siteUrl()));
}
