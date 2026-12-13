"use client";

import { cn } from "@/lib/utils";

/**
 * Единый контейнер для пары «метка + поле ввода» во всех формах сайта.
 * Обеспечивает визуальную согласованность: одинаковые отступы, шрифты,
 * цвета меток и состояния фокуса.
 */
interface FormFieldProps {
  id: string;
  label: string;
  hint?: string;
  error?: string | boolean;
  className?: string;
  children: React.ReactNode;
}

export function FormField({
  id,
  label,
  hint,
  className,
  children,
}: FormFieldProps) {
  return (
    <div className={cn("space-y-1.5", className)}>
      <label
        htmlFor={id}
        className="text-sm font-semibold text-stone-700"
      >
        {label}
      </label>
      {children}
      {hint && (
        <p className="text-xs text-stone-500">{hint}</p>
      )}
    </div>
  );
}
