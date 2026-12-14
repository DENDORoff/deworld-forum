"use client";

import { RouteError } from "@/components/ui/route-error";

export default function SettingsError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <RouteError
      error={error}
      reset={reset}
      title="Настройки не загрузились"
      description="Не удалось прочитать профиль или сессии. Попробуйте ещё раз."
      returnHref="/"
      returnLabel="На главную"
    />
  );
}
