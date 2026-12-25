import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { TelegramWidget } from "@/components/auth/telegram-widget";
import { safeCallbackUrl } from "@/lib/safe-callback";
import { getServerSession } from "@/lib/server-auth";
import { telegramBotUsername } from "@/lib/telegram";

export const metadata: Metadata = {
  title: "Вход через Telegram",
  description: "Войдите в аккаунт DEWORLD через Telegram.",
  robots: { index: false, follow: false },
};

export default function TelegramSignInPage({
  searchParams,
}: {
  searchParams: Promise<{ callbackUrl?: string }>;
}) {
  return (
    <section className="mx-auto max-w-lg px-4 py-14 sm:px-6 lg:py-20">
      <Suspense fallback={<div className="skeleton h-64 rounded-2xl" />}>
        <TelegramContent searchParams={searchParams} />
      </Suspense>
    </section>
  );
}

async function TelegramContent({
  searchParams,
}: {
  searchParams: Promise<{ callbackUrl?: string }>;
}) {
  const [{ callbackUrl }, session, bot] = await Promise.all([
    searchParams,
    getServerSession(),
    telegramBotUsername(),
  ]);
  const linking = Boolean(session?.user?.id);
  const back = linking ? "/settings#oauth" : "/signin";

  return (
    <div className="panel p-8 text-center">
      <h1 className="font-display text-2xl text-stone-900">
        {linking ? "Привязка Telegram" : "Вход через Telegram"}
      </h1>
      <p className="mx-auto mt-3 max-w-sm leading-relaxed text-stone-600">
        Telegram передаст имя, никнейм и фото профиля. Номер телефона и контакты мы не
        получаем.
      </p>
      <div className="mt-8">
        {bot ? (
          <TelegramWidget bot={bot} callbackUrl={safeCallbackUrl(callbackUrl)} />
        ) : (
          <p role="alert" className="text-sm text-red-700">
            Telegram сейчас недоступен. Выберите другой способ входа.
          </p>
        )}
      </div>
      <Link
        href={back}
        className="focus-ring mt-8 inline-block text-sm font-semibold text-orange-700 hover:underline"
      >
        {linking ? "Вернуться в настройки" : "Другие способы входа"}
      </Link>
    </div>
  );
}
