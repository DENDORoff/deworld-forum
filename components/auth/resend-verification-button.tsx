"use client";

import { useActionState } from "react";
import { Loader2, MailCheck } from "lucide-react";

import {
  resendVerificationEmailAction,
  type ResendVerificationState,
} from "@/lib/actions/verify-email";

const initialState: ResendVerificationState = { status: "idle" };

export function ResendVerificationButton() {
  const [state, formAction, isPending] = useActionState(
    resendVerificationEmailAction,
    initialState,
  );

  return (
    <div className="flex flex-col items-start gap-2 sm:items-end">
      <form action={formAction}>
        <button
          type="submit"
          disabled={isPending || state.status === "success"}
          className="focus-ring inline-flex items-center gap-2 rounded-xl border border-amber-300 bg-white px-4 py-2 text-sm font-semibold text-amber-900 transition-colors hover:bg-amber-100 disabled:opacity-60"
        >
          {isPending ? (
            <Loader2 size={16} className="animate-spin" aria-hidden />
          ) : (
            <MailCheck size={16} aria-hidden />
          )}
          Отправить письмо
        </button>
      </form>
      {state.message && (
        <p
          role="status"
          className={
            state.status === "success"
              ? "text-xs text-emerald-800"
              : "text-xs text-red-700"
          }
        >
          {state.message}
        </p>
      )}
    </div>
  );
}
