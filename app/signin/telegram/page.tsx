import type { Metadata } from "next";
import { Suspense } from "react";

import { siteUrl } from "@/lib/utils";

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
    <Suspense fallback={<div className="skeleton h-96 rounded-2xl" />}>
      <TelegramSignInContent searchParams={searchParams} />
    </Suspense>
  );
}

async function TelegramSignInContent({
  searchParams,
}: {
  searchParams: Promise<{ callbackUrl?: string }>;
}) {
  const { callbackUrl } = await searchParams;
  const cb = callbackUrl ?? "/forum";
  const authUrl = new URL(cb, siteUrl()).toString();

  return (
    <section className="mx-auto max-w-2xl px-4 py-10 sm:px-6 lg:py-16">
      <h1 className="font-display text-2xl text-stone-900">Вход через Telegram</h1>
      <p className="mt-3 max-w-md leading-relaxed text-stone-600">
        Нажмите кнопку ниже, чтобы войти через Telegram. Мы запросим только ваш никнейм и
        ID аккаунта — номер телефона и контакты не передаются.
      </p>

      <div className="mt-8 flex justify-center">
        <script
          async
          src="https://telegram.org/js/telegram-widget.js?2"
          data-telegram-login="deworld_bot"
          data-size="medium"
          data-corner-radius="8"
          data-userpic="true"
          data-request-access="write"
          data-auth-url={authUrl}
        />
        <div
          className="telegram-login-widget"
          data-bot-name="deworld_bot"
          data-request-access="write"
          data-size="medium"
          data-corner-radius="8"
          data-userpic="true"
          data-auth-url={authUrl}
        />
      </div>

      <p className="mt-6 text-sm text-stone-500">
        Если кнопка не отображается, убедитесь, что у вас есть аккаунт Telegram и бот
        @deworld_bot настроен администратором.
      </p>
    </section>
  );
}
