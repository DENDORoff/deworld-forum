"use client";

import { useActionState } from "react";
import { Loader2, Save } from "lucide-react";

import {
  updateProfileAction,
  updateUsernameAction,
  updatePasswordAction,
  type SettingsFormState,
} from "@/lib/actions/settings";
import { cn } from "@/lib/utils";
import { FormField } from "@/components/ui/form-field";
import { FormInput } from "@/components/ui/form-input";

const initialState: SettingsFormState = { status: "idle" };

function FormMessage({ state }: { state: SettingsFormState }) {
  if (state.status === "idle" || !state.message) return null;
  return (
    <p
      role="alert"
      className={cn(
        "rounded-xl border px-4 py-2.5 text-sm",
        state.status === "success"
          ? "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-900/20 dark:text-emerald-300"
          : "border-red-200 bg-red-50 text-red-800 dark:border-red-800 dark:bg-red-900/20 dark:text-red-300",
      )}
    >
      {state.message}
    </p>
  );
}

export function ProfileForm({
  defaultName,
}: {
  defaultName: string;
}) {
  const [state, formAction, isPending] = useActionState(updateProfileAction, initialState);

  return (
    <form action={formAction} className="space-y-4">
      <FormField
        id="profile-name"
        label="Отображаемое имя"
        hint="Показывается в профиле, постах и комментариях"
      >
        <FormInput
          id="profile-name"
          name="name"
          type="text"
          required
          maxLength={80}
          defaultValue={defaultName}
        />
      </FormField>
      <p className="mt-1 text-xs text-stone-500 dark:text-stone-400">
        Аватар автоматически подтягивается из вашего привязанного Minecraft-аккаунта
        (голова скина). Если ник не найден — используется рандомный скин.
        Загрузка собственной картинки недоступна.
      </p>
      <FormMessage state={state} />
      <button
        type="submit"
        disabled={isPending}
        className="focus-ring inline-flex items-center gap-2 rounded-xl bg-orange-500 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-orange-600 disabled:opacity-60"
      >
        {isPending ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
        Сохранить
      </button>
    </form>
  );
}

export function UsernameForm({ defaultUsername }: { defaultUsername: string }) {
  const [state, formAction, isPending] = useActionState(updateUsernameAction, initialState);

  return (
    <form action={formAction} className="space-y-4">
      <div className="mt-1.5 flex items-center gap-2">
        <span className="inline-flex items-center rounded-l-xl border border-r-0 border-stone-200 bg-stone-50 px-4 text-stone-400 dark:border-stone-700 dark:bg-stone-900/40 dark:text-stone-500">
          @
        </span>
        <FormField
          id="username"
          label="Логин на форуме"
          hint="Логин фигурирует в ссылках на профиль. Меняйте осознанно."
          className="mt-0"
        >
          <FormInput
            id="username"
            name="username"
            type="text"
            required
            pattern="[A-Za-z0-9_]{3,24}"
            defaultValue={defaultUsername}
            className="rounded-l-none rounded-r-xl"
          />
        </FormField>
      </div>
      <FormMessage state={state} />
      <button
        type="submit"
        disabled={isPending}
        className="focus-ring inline-flex items-center gap-2 rounded-xl border border-stone-200 bg-white px-5 py-2.5 text-sm font-semibold text-stone-700 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-200 transition-colors hover:border-orange-300 hover:text-orange-900 dark:hover:border-orange-400 dark:hover:text-white disabled:opacity-60"
      >
        {isPending ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
        Обновить логин
      </button>
    </form>
  );
}

export function PasswordForm() {
  const [state, formAction, isPending] = useActionState(updatePasswordAction, initialState);

  return (
    <form action={formAction} className="space-y-4" autoComplete="off">
      <FormField
        id="current-password"
        label="Текущий пароль"
      >
        <FormInput
          id="current-password"
          name="currentPassword"
          type="password"
          required
          autoComplete="current-password"
        />
      </FormField>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <FormField
            id="new-password"
            label="Новый пароль"
            hint="Минимум 8 символов, хотя бы одна буква и одна цифра"
          >
            <FormInput
              id="new-password"
              name="newPassword"
              type="password"
              required
              autoComplete="new-password"
            />
          </FormField>
        </div>
        <div>
          <FormField
            id="confirm-password"
            label="Повторите пароль"
          >
            <FormInput
              id="confirm-password"
              name="confirmPassword"
              type="password"
              required
              autoComplete="new-password"
            />
          </FormField>
        </div>
      </div>
      <FormMessage state={state} />
      <button
        type="submit"
        disabled={isPending}
        className="focus-ring inline-flex items-center gap-2 rounded-xl bg-stone-900 px-5 py-2.5 text-sm font-semibold text-amber-300 dark:bg-stone-950 dark:text-amber-200 transition-colors hover:bg-stone-800 dark:hover:bg-stone-900 disabled:opacity-60"
      >
        {isPending ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
        Изменить пароль
      </button>
    </form>
  );
}
