"use client";

import { cn } from "@/lib/utils";

/**
 * Единая кнопка действия формы. Классы btn-* описаны в app/globals.css.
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
        "focus-ring px-5 py-2.5 text-sm",
        variant === "primary"
          ? "btn-primary"
          : variant === "secondary"
            ? "btn-secondary"
            : "btn-danger",
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
}
