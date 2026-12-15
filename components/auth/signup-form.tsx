"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  Check,
  Eye,
  EyeOff,
  Loader2,
  UserPlus,
  X,
} from "lucide-react";

import { registerAction, type AuthFormState } from "@/lib/actions/auth";
import { cn } from "@/lib/utils";
import { Turnstile } from "@/components/turnstile";
import { FormField } from "@/components/ui/form-field";
import { FormInput } from "@/components/ui/form-input";

const initialState: AuthFormState = { status: "idle" };

const USERNAME_RE = /^[A-Za-z0-9_]{3,24}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function passwordChecks(password: string) {
  return [
    { ok: password.length >= 8, label: "минимум 8 символов" },
    { ok: /[a-zA-Zа-яА-ЯёЁ]/.test(password), label: "хотя бы одна буква" },
    { ok: /[0-9]/.test(password), label: "хотя бы одна цифра" },
  ];
}

export function SignUpForm() {
  const [state, formAction, isPending] = useActionState(registerAction, initialState);
  const [showPassword, setShowPassword] = useState(false);
  const [password, setPassword] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [consent, setConsent] = useState(false);
  const [ageConsent, setAgeConsent] = useState(false);

  const checks = passwordChecks(password);
  const passwordValid = checks.every((check) => check.ok);
  const usernameValid = USERNAME_RE.test(username);
  const emailValid = EMAIL_RE.test(email);
  const consentValid = consent && ageConsent;
  const fieldErrors = state.fieldErrors ?? {};

  const usernameError =
    fieldErrors.username ?? (username.length > 0 && !usernameValid
      ? "3–24 символа: латиница, цифры и «_»"
      : undefined);
  const emailError =
    fieldErrors.email ??
    (email.length > 0 && !emailValid ? "Похоже, в адресе опечатка" : undefined);

  return (
    <form action={formAction} className="space-y-4" noValidate>
      <FormField
        id="username"
        label="Логин на форуме"
        hint="Латиница, цифры и «_», 3–24 символа"
        error={usernameError}
      >
        <FormInput
          id="username"
          name="username"
          type="text"
          required
          autoComplete="username"
          placeholder="Steve_2026"
          value={username}
          onChange={(event) => setUsername(event.target.value)}
          error={Boolean(usernameError)}
          aria-invalid={Boolean(usernameError)}
          aria-describedby={usernameError ? "username-error" : undefined}
        />
        {usernameError && (
          <p id="username-error" role="alert" className="text-xs text-red-600">
            {usernameError}
          </p>
        )}
      </FormField>

      <FormField id="reg-email" label="Email" error={emailError}>
        <FormInput
          id="reg-email"
          name="email"
          type="email"
          required
          autoComplete="email"
          placeholder="you@example.com"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          error={Boolean(emailError)}
          aria-invalid={Boolean(emailError)}
          aria-describedby={emailError ? "email-error" : undefined}
        />
        {emailError && (
          <p id="email-error" role="alert" className="text-xs text-red-600">
            {emailError}
          </p>
        )}
      </FormField>

      <FormField id="reg-password" label="Пароль" hint="Минимум 8 символов, буква и цифра">
        <div className="relative">
          <FormInput
            id="reg-password"
            name="password"
            type={showPassword ? "text" : "password"}
            required
            autoComplete="new-password"
            placeholder="Придумайте надёжный пароль"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            error={Boolean(fieldErrors.password)}
            aria-invalid={Boolean(fieldErrors.password)}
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
        <ul className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1" aria-live="polite">
          {checks.map((check) => (
            <li
              key={check.label}
              className={cn(
                "flex items-center gap-1 text-xs transition-colors",
                check.ok ? "text-emerald-700" : "text-stone-400",
              )}
            >
              {check.ok ? <Check size={12} aria-hidden /> : <X size={12} aria-hidden />}
              {check.label}
            </li>
          ))}
        </ul>
        {fieldErrors.password && (
          <p role="alert" className="text-xs text-red-600">
            {fieldErrors.password}
          </p>
        )}
      </FormField>

      <fieldset className="space-y-3 rounded-xl border border-stone-100 bg-stone-50/60 p-4">
        <legend className="sr-only">Согласия</legend>
        <label
          htmlFor="consent"
          className="flex cursor-pointer items-start gap-3 text-sm text-stone-700"
        >
          <input
            id="consent"
            name="consent"
            type="checkbox"
            required
            checked={consent}
            onChange={(event) => setConsent(event.target.checked)}
            className="mt-0.5 h-4 w-4 shrink-0 rounded accent-orange-500"
          />
          <span>
            Я соглашаюсь с{" "}
            <Link
              href="/legal/terms"
              className="font-semibold text-orange-800 hover:underline"
              target="_blank"
            >
              Условиями использования
            </Link>{" "}
            и{" "}
            <Link
              href="/legal/consent"
              className="font-semibold text-orange-800 hover:underline"
              target="_blank"
            >
              политикой обработки персональных данных
            </Link>
            <span aria-hidden="true"> *</span>
          </span>
        </label>
        <label
          htmlFor="ageConsent"
          className="flex cursor-pointer items-start gap-3 text-sm text-stone-700"
        >
          <input
            id="ageConsent"
            name="ageConsent"
            type="checkbox"
            required
            checked={ageConsent}
            onChange={(event) => setAgeConsent(event.target.checked)}
            className="mt-0.5 h-4 w-4 shrink-0 rounded accent-orange-500"
          />
          <span>
            Мне исполнилось <strong>14 лет</strong>, или я действую с согласия
            родителей
            <span aria-hidden="true"> *</span>
          </span>
        </label>
        {(fieldErrors.consent || fieldErrors.ageConsent) && (
          <p role="alert" className="text-xs text-red-600">
            {fieldErrors.consent ?? fieldErrors.ageConsent}
          </p>
        )}
      </fieldset>

      {state.status === "error" && state.message && (
        <p
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          <AlertCircle size={16} className="mt-0.5 shrink-0" aria-hidden />
          {state.message}
        </p>
      )}

      <Turnstile
        key={JSON.stringify({
          status: state.status,
          message: state.message ?? "",
          fields: state.fieldErrors ?? {},
        })}
      />

      <button
        type="submit"
        disabled={
          isPending ||
          !usernameValid ||
          !emailValid ||
          !passwordValid ||
          !consentValid
        }
        className="focus-ring flex w-full items-center justify-center gap-2 rounded-xl bg-orange-500 px-5 py-3.5 font-semibold text-white shadow-sm shadow-orange-500/30 transition-colors hover:bg-brand-hover disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isPending ? (
          <Loader2 size={18} className="animate-spin" aria-hidden />
        ) : (
          <UserPlus size={18} aria-hidden />
        )}
        Создать аккаунт
      </button>
      <p className="text-xs leading-relaxed text-stone-500">
        После регистрации пришлём письмо для подтверждения адреса. До подтверждения
        действуют ограничения на публикацию.
      </p>
    </form>
  );
}
