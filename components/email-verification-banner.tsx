import { MailWarning } from "lucide-react";

import { getServerSession } from "@/lib/server-auth";
import { prisma } from "@/lib/db";
import { ResendVerificationButton } from "@/components/auth/resend-verification-button";

/**
 * Плашка для аккаунтов с неподтверждённым email.
 * Читает состояние из БД, а не из JWT, чтобы после подтверждения плашка
 * исчезала сразу, не дожидаясь обновления токена.
 */
export async function EmailVerificationBanner() {
  const session = await getServerSession();
  if (!session?.user?.id) return null;

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { email: true, emailVerified: true },
  });
  if (!user?.email || user.emailVerified) return null;

  return (
    <div className="border-b border-amber-200 bg-amber-50">
      <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="flex items-start gap-3">
          <MailWarning size={20} className="mt-0.5 shrink-0 text-amber-700" aria-hidden />
          <div className="min-w-0 text-sm">
            <p className="font-semibold text-amber-900">Подтвердите почту</p>
            <p className="mt-0.5 text-amber-800">
              Адрес <span className="font-medium">{user.email}</span> ещё не
              подтверждён. До подтверждения действуют ограничения на создание тем и
              ответов.
            </p>
          </div>
        </div>
        <ResendVerificationButton />
      </div>
    </div>
  );
}
