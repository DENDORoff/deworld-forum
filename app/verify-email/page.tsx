import Link from "next/link";
import type { Metadata } from "next";
import { Suspense } from "react";
import { CheckCircle2, MailWarning, XCircle } from "lucide-react";

import { consumeVerificationToken } from "@/lib/email-verification";

export const metadata: Metadata = {
  title: "Подтверждение email",
  description: "Подтверждение адреса электронной почты на форуме DEWORLD.",
  robots: { index: false, follow: false },
};

export default function VerifyEmailPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  return (
    <Suspense fallback={<VerifySkeleton />}>
      <VerifyContent searchParams={searchParams} />
    </Suspense>
  );
}

async function VerifyContent({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token } = await searchParams;
  const result = token
    ? await consumeVerificationToken(token)
    : {
        ok: false,
        message: "Ссылка неполная. Откройте письмо и перейдите по кнопке ещё раз.",
      };

  return (
    <section className="mx-auto max-w-xl px-4 py-16 sm:px-6">
      <div className="rounded-2xl border border-orange-100 bg-white p-8 text-center shadow-sm">
        <span
          className={`mx-auto flex h-16 w-16 items-center justify-center rounded-2xl ${
            result.ok ? "bg-emerald-100 text-emerald-700" : "bg-red-100 text-red-600"
          }`}
        >
          {result.ok ? (
            <CheckCircle2 size={32} aria-hidden />
          ) : token ? (
            <XCircle size={32} aria-hidden />
          ) : (
            <MailWarning size={32} aria-hidden />
          )}
        </span>
        <h1 className="mt-5 font-display text-2xl text-stone-900">
          {result.ok ? "Email подтверждён" : "Не удалось подтвердить email"}
        </h1>
        <p className="mt-2 leading-relaxed text-stone-600">{result.message}</p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/forum"
            className="focus-ring inline-flex items-center rounded-xl bg-orange-500 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-hover"
          >
            Перейти на форум
          </Link>
          <Link
            href="/settings"
            className="focus-ring inline-flex items-center rounded-xl border border-stone-200 bg-white px-5 py-2.5 text-sm font-semibold text-stone-700 transition-colors hover:border-orange-300 hover:text-orange-900"
          >
            В настройки
          </Link>
        </div>
      </div>
    </section>
  );
}

function VerifySkeleton() {
  return (
    <div className="mx-auto max-w-xl px-4 py-16 sm:px-6" aria-hidden>
      <div className="skeleton h-64 rounded-2xl" />
    </div>
  );
}
