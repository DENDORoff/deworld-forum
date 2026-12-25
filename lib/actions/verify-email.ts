/**
 * Повторная отправка письма для подтверждения email.
 */
"use server";

import { auth } from "@/auth";
import { prisma } from "@/lib/db";
import { issueVerificationEmail } from "@/lib/email-verification";
import { rateLimit } from "@/lib/rate-limit";

export interface ResendVerificationState {
  status: "idle" | "success" | "error";
  message?: string;
}

export async function resendVerificationEmailAction(): Promise<ResendVerificationState> {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) {
    return { status: "error", message: "Войдите в аккаунт, чтобы подтвердить email." };
  }

  const rl = await rateLimit(`verify-resend:${userId}`, 3, 15 * 60 * 1000);
  if (!rl.success) {
    return {
      status: "error",
      message: "Письмо уже отправлено недавно. Проверьте почту и папку «Спам».",
    };
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, email: true, username: true, name: true, emailVerified: true },
  });
  if (!user) {
    return { status: "error", message: "Аккаунт не найден." };
  }
  if (!user.email) {
    return { status: "error", message: "У аккаунта нет email — добавьте его в профиле." };
  }
  if (user.emailVerified) {
    return { status: "success", message: "Email уже подтверждён." };
  }

  const result = await issueVerificationEmail(user);
  if (result.ok) {
    return {
      status: "success",
      message: `Письмо отправлено на ${user.email}. Проверьте «Входящие» и «Спам».`,
    };
  }

  switch (result.reason) {
    case "mail-disabled":
      return {
        status: "error",
        message: "Почтовый шлюз ещё не подключён. Попросите администрацию подтвердить адрес вручную.",
      };
    case "send-failed":
      return {
        status: "error",
        message: "Не удалось отправить письмо. Попробуйте позже или напишите в поддержку.",
      };
    default:
      return { status: "error", message: "Не удалось отправить письмо." };
  }
}
