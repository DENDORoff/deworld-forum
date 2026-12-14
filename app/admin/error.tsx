"use client";

import { RouteError } from "@/components/ui/route-error";

export default function AdminError({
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
      title="Админ-панель не загрузилась"
      description="Не удалось получить данные управления. Попробуйте ещё раз."
      returnHref="/admin"
      returnLabel="В админку"
    />
  );
}
