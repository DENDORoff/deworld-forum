"use client";

import { useActionState, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  LogIn,
} from "lucide-react";

import { signInAction, type AuthFormState } from "@/lib/actions/auth";
import { Turnstile } from "@/components/turnstile";
import { FormField } from "@/components/ui/form-field";
import { FormInput } from "@/components/ui/form-input";

const initialState: AuthFormState = { status: "idle" };

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Вход в два этапа:
 *  1. email + пароль;
 *  2. если у аккаунта включена 2FA — подтверждение входа кодом.
 * Второй шаг показывается только после ответа сервера, поэтому лишней
 * кнопки «У меня включена 2FA» больше нет.
 */
export function SignInForm({ callbackUrl }: { callbackUrl: string }) {
  const [state, formAction, isPending] = useActionState(signInAction, initialState);
  const [showPassword, setShowPassword] = useState(false);
  // Шаг выводится из ответа сервера: пока 2FA не запрошена — показываем пароль.
  // «Назад» запоминает конкретный ответ, чтобы не возвращаться на шаг кода.
  const [dismissedState, setDismissedState] = useState<AuthFormState | null>(null);
  const step: "credentials" | "totp" =
    state.totpRequired && dismissedState !== state ? "totp" : "credentials";

  // Контролируемые поля: сохраняем значения между шагами и после ошибок.
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [totp, setTotp] = useState("");

  const emailValid = EMAIL_RE.test(email.trim());
  const canSubmitCredentials = emailValid && password.length > 0;
  const canSubmitTotp = /^\d{6}$/.test(totp.replace(/\s/g, ""));

  return (
    <form action={formAction} className="space-y-4" noValidate>
      <input type="hidden" name="callbackUrl" value={callbackUrl} />

      {step === "credentials" ? (
        <>
          <FormField
            id="email"
            label="Email"
            hint="Тот же адрес, что при регистрации"
            error={email.length > 0 && !emailValid ? "Похоже, в адресе опечатка" : undefined}
          >
            <FormInput
              id="email"
              name="email"
              type="email"
              required
              autoComplete="email"
              placeholder="you@example.com"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              error={email.length > 0 && !emailValid}
              aria-invalid={email.length > 0 && !emailValid}
            />
          </FormField>

          <FormField id="password" label="Пароль">
            <div className="relative">
              <FormInput
                id="password"
                name="password"
                type={showPassword ? "text" : "password"}
                required
                autoComplete="current-password"
                placeholder="Ваш пароль"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
              />
              <button
                type="button"
                onClick={() => setShowPassword((value) => !value)}
                aria-label={showPassword ? "Скрыть пароль" : "Показать пароль"}
                className="focus-ring absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1 text-stone-400 transition-colors hover:text-stone-700"
              >
                {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
              </button>
            </div>
          </FormField>
        </>
      ) : (
        <>
          <div className="flex items-start gap-3 rounded-xl border border-orange-200 bg-orange-50/50 px-4 py-3">
            <KeyRound size={18} className="mt-0.5 shrink-0 text-orange-600" aria-hidden />
            <div className="min-w-0 text-sm text-stone-700">
              <p className="font-semibold text-stone-900">Подтвердите вход</p>
              <p className="mt-0.5 text-stone-600">
                Для аккаунта <span className="font-medium">{email}</span> включена
                двухэтапная аутентификация. Введите код из приложения.
              </p>
            </div>
          </div>

          {/* Поля первого шага остаются в форме, но не показываются */}
          <input type="hidden" name="email" value={email} />
          <input type="hidden" name="password" value={password} />

          <FormField
            id="totp"
            label="Код из приложения"
            hint="6 цифр из Google Authenticator, Aegis или аналога"
          >
            <FormInput
              id="totp"
              name="totp"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={7}
              placeholder="123456"
              autoFocus
              value={totp}
              onChange={(event) => setTotp(event.target.value)}
              className="border-orange-300 bg-orange-50/40 tracking-[0.3em]"
            />
          </FormField>

          <button
            type="button"
            onClick={() => setDismissedState(state)}
            className="focus-ring inline-flex items-center gap-1.5 text-xs font-medium text-stone-500 transition-colors hover:text-orange-700"
          >
            <ArrowLeft size={14} aria-hidden />
            Вернуться к email и паролю
          </button>
        </>
      )}

      {state.status === "error" && state.message && (
        <p
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          <AlertCircle size={16} className="mt-0.5 shrink-0" aria-hidden />
          {state.message}
        </p>
      )}

      {step === "credentials" && (
        // key пересоздаёт виджет после ответа сервера: токен Turnstile одноразовый.
        <Turnstile
          key={`${state.status}:${state.message ?? ""}:${state.totpRequired ? 1 : 0}`}
        />
      )}

      <button
        type="submit"
        disabled={
          isPending ||
          (step === "credentials" ? !canSubmitCredentials : !canSubmitTotp)
        }
        className="focus-ring flex w-full items-center justify-center gap-2 rounded-xl bg-orange-500 px-5 py-3.5 font-semibold text-white shadow-sm shadow-orange-500/30 transition-colors hover:bg-brand-hover disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isPending ? (
          <Loader2 size={18} className="animate-spin" aria-hidden />
        ) : step === "totp" ? (
          <KeyRound size={18} aria-hidden />
        ) : (
          <LogIn size={18} aria-hidden />
        )}
        {step === "totp" ? "Подтвердить вход" : "Войти"}
      </button>
    </form>
  );
}
