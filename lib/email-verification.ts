/**
 * Подтверждение email: одноразовый токен (в БД — только SHA-256 хэш),
 * письмо со ссылкой живёт 24 часа. Повторная отправка аннулирует старый токен.
 *
 * Пока SMTP не настроен, токен не создаётся: пользователь видит честное
 * сообщение вместо «письмо отправлено», которого не будет.
 */
import "server-only";

import { createHash, randomBytes } from "node:crypto";

import { prisma } from "@/lib/db";
import { mailEnabled, sendMail } from "@/lib/mail";
import { absoluteUrl } from "@/lib/utils";

const TOKEN_TTL_MS = 24 * 60 * 60 * 1000; // 24 часа
const IDENTIFIER_PREFIX = "verify:";

export type VerificationIssueResult =
  | { ok: true }
  | { ok: false; reason: "no-email" | "mail-disabled" | "send-failed" };

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export interface VerificationEmailUser {
  id: string;
  email: string | null;
  username: string | null;
  name?: string | null;
}

/** Создаёт токен и отправляет письмо. Старые токены этого адреса удаляются. */
export async function issueVerificationEmail(
  user: VerificationEmailUser,
): Promise<VerificationIssueResult> {
  if (!user.email) return { ok: false, reason: "no-email" };
  if (!mailEnabled()) {
    console.log(
      `[verify-email] SMTP не настроен — подтверждение для ${user.email} не отправлено`,
    );
    return { ok: false, reason: "mail-disabled" };
  }

  const token = randomBytes(32).toString("base64url");
  const tokenHash = hashToken(token);
  const identifier = `${IDENTIFIER_PREFIX}${user.email}`;
  const expires = new Date(Date.now() + TOKEN_TTL_MS);

  await prisma.verificationToken.deleteMany({ where: { identifier } });
  await prisma.verificationToken.create({
    data: { identifier, token: tokenHash, expires },
  });

  const verifyUrl = absoluteUrl(`/verify-email?token=${token}`);
  const displayName = user.name ?? user.username ?? "игрок";

  const sent = await sendMail({
    to: user.email,
    subject: "Подтвердите email — DEWORLD",
    text: `Привет, ${displayName}! Подтвердите адрес на форуме DEWORLD по ссылке (действует 24 часа): ${verifyUrl}\n\nЕсли вы не регистрировались — просто проигнорируйте письмо.`,
    html: `<div style="font-family:Arial,sans-serif;max-width:480px;margin:0 auto;padding:24px;background:#fffaf2;border-radius:16px">
      <p style="font-size:18px;font-weight:700;color:#201405;margin:0 0 8px">Подтвердите email</p>
      <p style="color:#5a4632;line-height:1.5;margin:0 0 16px">Привет, ${escapeHtml(displayName)}! Подтвердите адрес, чтобы снять ограничения на публикацию на форуме DEWORLD.</p>
      <p style="margin:0 0 16px"><a href="${verifyUrl}" style="display:inline-block;background:#f97316;color:#fff;text-decoration:none;padding:12px 22px;border-radius:12px;font-weight:600">Подтвердить email</a></p>
      <p style="color:#8a735c;font-size:12px;line-height:1.5;margin:0">Ссылка действует 24 часа. Если вы не регистрировались — просто удалите это письмо.</p>
    </div>`,
  });

  if (!sent) {
    await prisma.verificationToken
      .deleteMany({ where: { identifier, token: tokenHash } })
      .catch(() => undefined);
    return { ok: false, reason: "send-failed" };
  }

  return { ok: true };
}

export interface VerificationResult {
  ok: boolean;
  message: string;
  username?: string | null;
}

/** Проверяет токен из ссылки и помечает email подтверждённым. */
export async function consumeVerificationToken(token: string): Promise<VerificationResult> {
  if (!token || token.length < 10 || token.length > 256) {
    return { ok: false, message: "Ссылка недействительна. Запросите новое письмо." };
  }

  const tokenHash = hashToken(token);
  const entry = await prisma.verificationToken.findFirst({
    where: { token: tokenHash, expires: { gt: new Date() } },
    select: { identifier: true },
  });

  if (!entry || !entry.identifier.startsWith(IDENTIFIER_PREFIX)) {
    return {
      ok: false,
      message: "Ссылка устарела или уже использована. Отправьте письмо ещё раз.",
    };
  }

  const email = entry.identifier.slice(IDENTIFIER_PREFIX.length);
  const user = await prisma.user.findUnique({
    where: { email },
    select: { id: true, username: true, emailVerified: true },
  });

  if (!user) {
    return { ok: false, message: "Аккаунт с таким email не найден." };
  }

  if (!user.emailVerified) {
    await prisma.$transaction([
      prisma.user.update({
        where: { id: user.id },
        data: { emailVerified: new Date() },
      }),
      prisma.verificationToken.deleteMany({ where: { identifier: entry.identifier } }),
    ]);

    try {
      await prisma.auditLog.create({
        data: { userId: user.id, action: "auth.email_verified" },
      });
    } catch (error) {
      console.error("[verify-email] не удалось записать аудит", error);
    }
  } else {
    await prisma.verificationToken
      .deleteMany({ where: { identifier: entry.identifier } })
      .catch(() => undefined);
  }

  return { ok: true, message: "Email подтверждён. Ограничения на публикацию сняты.", username: user.username };
}
