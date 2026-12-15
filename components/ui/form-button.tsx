"use client";

import { cn } from "@/lib/utils";

/**
 * Единая кнопка действия формы: серый фон для обычных действий,
 * оранжевый для основного CTA, красный для деструктивных.
 */
interface FormButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "destructive";
}

export function FormButton({
  variant = "primary",
  className,
  children,
  ...props
}: FormButtonProps) {
  return (
    <button
      type="button"
      className={cn(
        "focus-ring inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold transition-colors disabled:opacity-60",
        variant === "primary"
          ? "bg-orange-500 text-white hover:bg-brand-hover shadow-sm shadow-orange-500/30"
          : variant === "secondary"
            ? "bg-white border border-stone-200 text-stone-700 hover:border-orange-300 hover:text-orange-900"
            : "bg-red-50 border border-red-200 text-red-800 hover:border-red-300 hover:text-red-700",
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
}
