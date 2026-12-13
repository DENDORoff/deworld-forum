"use client";

import { cn } from "@/lib/utils";

/**
 * Единое текстовое поле ввода со скруглёнными углами, обводкой stone-200
 * и кольцом фокуса orange-500. Используется во всех формах сайта.
 */
interface FormInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  error?: boolean;
}

export function FormInput({
  className,
  error,
  ...props
}: FormInputProps) {
  return (
    <input
      {...props}
      className={cn(
        "focus-ring w-full rounded-xl border px-4 py-3 text-base transition-colors",
        error
          ? "border-red-400 focus:border-red-500"
          : "border-stone-200 focus:border-orange-500",
        error
          ? "placeholder:text-red-400"
          : "placeholder:text-stone-400",
        className,
      )}
    />
  );
}
