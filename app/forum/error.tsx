"use client";

import { RouteError } from "@/components/ui/route-error";

export default function ForumError({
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
      title="Форум не загрузился"
      description="Не удалось получить темы и разделы. Попробуйте ещё раз или вернитесь на главную."
      returnHref="/forum"
      returnLabel="К форуму"
    />
  );
}
