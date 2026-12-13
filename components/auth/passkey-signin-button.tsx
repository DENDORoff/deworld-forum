"use client";

import { useState, useTransition } from "react";
import { startAuthentication } from "@simplewebauthn/browser";
import { Fingerprint, Loader2 } from "lucide-react";

import { passkeySignInAction } from "@/lib/actions/auth";

/**
 * Вход по passkey (Windows Hello, Touch ID, Face ID, ключ безопасности).
 * Challenge выдаёт сервер, подпись проверяется в Auth.js-провайдере «passkey».
 */
export function PasskeySignInButton({ callbackUrl }: { callbackUrl: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  async function handleClick() {
    setError(null);
    setBusy(true);
    try {
      const response = await fetch("/api/auth/webauthn/authenticate/start", {
        method: "POST",
      });
      if (!response.ok) {
        throw new Error("Не удалось подготовить вход по ключу.");
      }
      const options = await response.json();
      const assertion = await startAuthentication({ optionsJSON: options });

      setBusy(false);
      startTransition(async () => {
        const result = await passkeySignInAction(
          JSON.stringify(assertion),
          callbackUrl,
        );
        if (result.status === "error") {
          setError(result.message ?? "Не удалось войти по ключу доступа.");
        }
      });
    } catch (caught) {
      console.error(caught);
      setError(
        "Ключ не найден или вход отменён. Можно войти по паролю или добавить ключ в настройках.",
      );
      setBusy(false);
    }
  }

  const loading = busy || pending;

  return (
    <div>
      <button
        type="button"
        onClick={handleClick}
        disabled={loading}
        className="focus-ring flex w-full items-center justify-center gap-2 rounded-xl border border-stone-200 bg-white px-5 py-3 text-sm font-semibold text-stone-700 transition-colors hover:border-orange-300 hover:text-orange-900 disabled:opacity-60"
      >
        {loading ? (
          <Loader2 size={18} className="animate-spin" aria-hidden />
        ) : (
          <Fingerprint size={18} aria-hidden />
        )}
        Войти по ключу доступа
      </button>
      {error && (
        <p role="alert" className="mt-2 text-xs text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}
