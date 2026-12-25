import Link from "next/link";
import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";

import { getServerSession } from "@/lib/server-auth";
import { limboAuthEnabled } from "@/lib/limboauth";
import { safeCallbackUrl } from "@/lib/safe-callback";
import { configuredOAuthProviders } from "@/auth";
import { SignInForm } from "@/components/auth/signin-form";
import { MinecraftSignInForm } from "@/components/auth/minecraft-signin-form";
import { OAuthButtons } from "@/components/auth/oauth-buttons";
import { PasskeySignInButton } from "@/components/auth/passkey-signin-button";
import { SignInTabs } from "@/components/auth/signin-tabs";

export const metadata: Metadata = {
  title: "Вход",
  description: "Войдите в аккаунт DEWORLD — email, соцсети или ник Minecraft.",
  robots: { index: false, follow: false },
};

/** Тексты для кодов, с которыми Auth.js возвращает на страницу входа. */
function signInError(code: string | undefined): string | null {
  if (!code) return null;
  if (code === "OAuthAccountNotLinked") {
    return "Аккаунт с такой почтой уже есть. Войдите прежним способом и привяжите соцсеть в настройках.";
  }
  if (code === "AccessDenied") return "Вход отменён или этот аккаунт использовать нельзя.";
  return "Не удалось войти через выбранный сервис. Попробуйте ещё раз или выберите другой способ.";
}

export default function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ callbackUrl?: string; error?: string }>;
}) {
  return (
    <Suspense fallback={<AuthSkeleton />}>
      <SignInContent searchParams={searchParams} />
    </Suspense>
  );
}

async function SignInContent({
  searchParams,
}: {
  searchParams: Promise<{ callbackUrl?: string; error?: string }>;
}) {
  const session = await getServerSession();
  const { callbackUrl: rawCallback, error } = await searchParams;
  const callbackUrl = safeCallbackUrl(rawCallback);
  const errorMessage = signInError(error);

  if (session?.user?.id) redirect(callbackUrl);

  const minecraftEnabled = limboAuthEnabled();
  const hasOAuth = configuredOAuthProviders().length > 0;

  return (
    <section className="mx-auto grid max-w-6xl gap-0 px-4 py-10 sm:px-6 lg:grid-cols-12 lg:py-16">
      {/* Левая колонка — контекст и доверие */}
      <div className="min-w-0 lg:col-span-5">
        <h1 className="font-display text-3xl leading-tight text-stone-900">
          С возвращением в DEWORLD
        </h1>
        <p className="mt-3 max-w-md leading-relaxed text-stone-600">
          Войдите, чтобы писать на форуме, получать достижения и привязать Minecraft-ник.
          Данные используем строго по{" "}
          <Link href="/legal/privacy" className="font-semibold text-orange-800 hover:underline">
            политике конфиденциальности
          </Link>
          .
        </p>
        <ul className="mt-6 space-y-2 text-sm text-stone-600">
          <li>• Пароли хранятся только в виде хэша</li>
          <li>• Активные устройства видно в настройках, лишние можно отключить</li>
          <li>• Двухэтапный вход и ключи доступа включаются в настройках</li>
        </ul>
        <p className="mt-8 text-sm text-stone-500">
          Нет аккаунта?{" "}
          <Link href="/signup" className="font-semibold text-orange-700 hover:underline">
            Зарегистрируйтесь за минуту
          </Link>
        </p>
      </div>

      {/* Правая колонка — форма */}
      <div className="mt-8 min-w-0 lg:col-span-6 lg:col-start-7 lg:mt-0">
        <div className="panel p-6 sm:p-8">
          {errorMessage && (
            <p
              role="alert"
              className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
            >
              {errorMessage}
            </p>
          )}
          <div className="mb-6 space-y-3">
            <p className="text-sm font-semibold text-stone-800">
              Быстрый вход
            </p>
            <PasskeySignInButton callbackUrl={callbackUrl} />
            {hasOAuth && (
              <OAuthButtons callbackUrl={callbackUrl} label="Через соцсеть" />
            )}
          </div>
          <SignInTabs
            minecraftEnabled={minecraftEnabled}
            emailForm={<SignInForm callbackUrl={callbackUrl} />}
            minecraftForm={<MinecraftSignInForm callbackUrl={callbackUrl} />}
          />
          <p className="mt-6 text-center text-xs text-stone-500">
            <Link href="/forgot" className="font-semibold text-orange-700 hover:underline">
              Забыли пароль? Восстановите по почте
            </Link>
          </p>
        </div>
      </div>
    </section>
  );
}

function AuthSkeleton() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6" aria-hidden>
      <div className="grid gap-8 lg:grid-cols-12">
        <div className="min-w-0 lg:col-span-5">
          <div className="skeleton h-10 w-40" />
          <div className="skeleton mt-6 h-12 w-4/5" />
          <div className="skeleton mt-2 h-12 w-3/5" />
          <div className="skeleton mt-4 h-5 w-full" />
          <div className="skeleton mt-2 h-5 w-2/3" />
        </div>
        <div className="lg:col-span-6 lg:col-start-7">
          <div className="skeleton h-96 w-full rounded-2xl" />
        </div>
      </div>
    </div>
  );
}
