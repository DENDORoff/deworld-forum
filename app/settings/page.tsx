import Link from "next/link";
import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { KeyRound, Link2, Palette, ShieldCheck, Sword, UserRound, Trash2, UserCog, Monitor } from "lucide-react";
import QRCode from "qrcode";

import { getServerSession } from "@/lib/server-auth";
import { prisma } from "@/lib/db";
import { limboAuthEnabled } from "@/lib/limboauth";
import { totpKeyUri } from "@/lib/totp";
import { ProfileForm, UsernameForm, PasswordForm } from "@/components/settings/profile-form";
import { TotpSection } from "@/components/settings/totp-section";
import { MinecraftSection } from "@/components/settings/minecraft-section";
import { DangerZone } from "@/components/settings/danger-zone";
import { ThemeToggle } from "@/components/theme-toggle";
import { OAuthLinks } from "@/components/settings/oauth-links";
import { WebauthnSection } from "@/components/settings/webauthn-section";
import { listUserSessions, deleteSessionByIdAction, deleteAllSessionsAction } from "@/lib/actions/settings";

export const metadata: Metadata = {
  title: "Настройки аккаунта",
  description: "Профиль, пароль, двухфакторная аутентификация, привязка Minecraft и удаление аккаунта.",
  robots: { index: false, follow: false },
};

const SECTIONS = [
  { id: "profile", label: "Профиль", icon: UserRound },
  { id: "login", label: "Логин и пароль", icon: KeyRound },
  { id: "security", label: "Двухфакторная аутентификация", icon: ShieldCheck },
  { id: "minecraft", label: "Minecraft-аккаунт", icon: Sword },
  { id: "sessions", label: "Активные сессии", icon: Monitor },
  { id: "webauthn", label: "Ключи доступа (Passkeys)", icon: ShieldCheck },
  { id: "oauth", label: "Соцсети", icon: Link2 },
  { id: "appearance", label: "Тема оформления", icon: Palette },
  { id: "danger", label: "Опасная зона", icon: Trash2 },
] as const;

export default function SettingsPage() {
  return (
    <Suspense fallback={<SettingsSkeleton />}>
      <SettingsContent />
    </Suspense>
  );
}

async function SettingsContent() {
  const session = await getServerSession();
  if (!session?.user?.id) redirect("/signin?callbackUrl=/settings");

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: {
      name: true,
      username: true,
      image: true,
      email: true,
      totpEnabled: true,
      totpSecret: true,
      minecraftUsername: true,
      createdAt: true,
    },
  });
  if (!user) redirect("/api/auth/signout");

  const userSessions = await listUserSessions();

  // QR-код показываем только на шаге подтверждения (секрет есть, 2FA ещё не включена)
  let qrDataUrl: string | null = null;
  let manualSecret: string | null = null;
  if (!user.totpEnabled && user.totpSecret) {
    const account = user.email ?? user.username ?? session.user.id;
    manualSecret = user.totpSecret;
    qrDataUrl = await QRCode.toDataURL(totpKeyUri(user.totpSecret, account), {
      margin: 1,
      width: 180,
    });
  }

  return (
    <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-orange-600">
        <UserCog size={14} aria-hidden /> Аккаунт
      </p>
      <h1 className="mt-2 font-display text-2xl text-stone-900 sm:text-3xl">
        Настройки профиля
      </h1>

      <div className="mt-8 grid gap-10 lg:grid-cols-12">
        {/* Якорная навигация */}
        <nav aria-label="Разделы настроек" className="min-w-0 lg:col-span-3">
          <ul className="flex gap-2 overflow-x-auto pb-1 lg:sticky lg:top-20 lg:flex-col lg:overflow-visible">
            {SECTIONS.map((section) => (
              <li key={section.id} className="shrink-0">
                <a
                  href={`#${section.id}`}
                  className="focus-ring flex items-center gap-2 whitespace-nowrap rounded-xl px-4 py-2.5 text-sm font-medium text-stone-600 transition-colors hover:bg-orange-50 hover:text-orange-900"
                >
                  <section.icon size={16} aria-hidden />
                  {section.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        {/* Секции */}
        <div className="min-w-0 space-y-8 lg:col-span-9">
          <section id="profile" aria-labelledby="profile-heading" className="scroll-mt-24 rounded-2xl border border-orange-100 bg-white p-6 shadow-sm">
            <h2 id="profile-heading" className="font-display text-lg text-stone-900">
              Профиль
            </h2>
            <div className="mt-4">
              <ProfileForm defaultName={user.name ?? ""} />
            </div>
          </section>

          <section id="login" aria-labelledby="login-heading" className="scroll-mt-24 rounded-2xl border border-orange-100 bg-white p-6 shadow-sm">
            <h2 id="login-heading" className="font-display text-lg text-stone-900">
              Логин и пароль
            </h2>
            <div className="mt-4 space-y-8">
              <UsernameForm defaultUsername={user.username ?? ""} />
              <div className="border-t border-stone-100 pt-6">
                <PasswordForm />
              </div>
            </div>
          </section>

          <section id="security" aria-labelledby="security-heading" className="scroll-mt-24 rounded-2xl border border-orange-100 bg-white p-6 shadow-sm">
            <h2 id="security-heading" className="font-display text-lg text-stone-900">
              Двухфакторная аутентификация
            </h2>
            <div className="mt-4">
              <TotpSection totpEnabled={user.totpEnabled} qrDataUrl={qrDataUrl} manualSecret={manualSecret} />
            </div>
          </section>

          <section id="minecraft" aria-labelledby="minecraft-heading" className="scroll-mt-24 rounded-2xl border border-orange-100 bg-white p-6 shadow-sm">
            <h2 id="minecraft-heading" className="font-display text-lg text-stone-900">
              Minecraft-аккаунт
            </h2>
            <div className="mt-4">
              <MinecraftSection enabled={limboAuthEnabled()} minecraftUsername={user.minecraftUsername} />
            </div>
          </section>

          <section id="webauthn" aria-labelledby="webauthn-heading" className="scroll-mt-24 rounded-2xl border border-orange-100 bg-white p-6 shadow-sm">
            <h2 id="webauthn-heading" className="font-display text-lg text-stone-900">
              Ключи доступа (Passkeys)
            </h2>
            <div className="mt-4">
              <WebauthnSection />
            </div>
          </section>

          <section id="sessions" aria-labelledby="sessions-heading" className="scroll-mt-24 rounded-2xl border border-orange-100 bg-white p-6 shadow-sm">
            <h2 id="sessions-heading" className="font-display text-lg text-stone-900">
              Активные сессии
            </h2>
            <p className="mt-1 text-sm text-stone-600">
              Все сессии вашего аккаунта. Завершите подозрительные или все сразу.
            </p>
            <div className="mt-4 space-y-2">
              {userSessions.length === 0 ? (
                <p className="text-sm text-stone-500">Активных сессий не найдено.</p>
              ) : (
                userSessions.map((s) => (
                  <form
                    key={s.id}
                    action={deleteSessionByIdAction}
                    className="flex items-center justify-between gap-3 rounded-xl border border-stone-100 bg-white p-3 dark:border-stone-700 dark:bg-stone-900/40"
                  >
                    <input type="hidden" name="sessionId" value={s.id} />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-stone-900 dark:text-stone-100 truncate">
                        {s.userAgent || "Неизвестное устройство"}
                      </p>
                      <p className="text-xs text-stone-500 dark:text-stone-400">
                        {s.ipAddress || "Неизвестный IP"} ·
                        {new Date(s.expires).toLocaleString("ru-RU")}
                      </p>
                    </div>
                    <button
                      type="submit"
                      className="focus-ring inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-xs font-medium text-stone-600 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-200 transition-colors hover:bg-red-50 hover:text-red-700 dark:hover:bg-red-900/20"
                    >
                      Завершить
                    </button>
                  </form>
                ))
              )}
            </div>
            <div className="mt-4">
              <form action={deleteAllSessionsAction}>
                <button
                  type="submit"
                  className="focus-ring inline-flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-sm font-semibold text-red-700 dark:border-red-800 dark:bg-red-900/20 dark:text-red-400 transition-colors hover:bg-red-100 dark:hover:bg-red-900/30"
                >
                  Завершить все сессии
                </button>
              </form>
            </div>
          </section>

          <OAuthLinks />

          <section id="appearance" aria-labelledby="appearance-heading" className="scroll-mt-24 rounded-2xl border border-orange-100 bg-white p-6 shadow-sm">
            <h2 id="appearance-heading" className="font-display text-lg text-stone-900">
              Тема оформления
            </h2>
            <div className="mt-4">
              <ThemeToggle />
            </div>
          </section>

          <section id="danger" aria-labelledby="danger-heading" className="scroll-mt-24 rounded-2xl border border-red-200 bg-red-50/40 p-6">
            <h2 id="danger-heading" className="font-display text-lg text-red-900">
              Опасная зона
            </h2>
            <div className="mt-4">
              <DangerZone />
            </div>
          </section>

          <div className="mt-8">
            <Link
              href={user.username ? `/profile/${user.username}` : "/profile"}
              className="focus-ring inline-flex items-center gap-2 rounded-xl border border-orange-100 bg-orange-50/50 px-4 py-3 text-sm font-semibold text-orange-900 transition-colors hover:bg-orange-50"
            >
              Открыть мой профиль →
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

function SettingsSkeleton() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6" aria-hidden>
      <div className="skeleton h-8 w-56" />
      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        <div className="skeleton h-48 min-w-0 lg:col-span-3" />
        <div className="min-w-0 space-y-4 lg:col-span-9">
          <div className="skeleton h-44" />
          <div className="skeleton h-64" />
          <div className="skeleton h-44" />
        </div>
      </div>
    </div>
  );
}
