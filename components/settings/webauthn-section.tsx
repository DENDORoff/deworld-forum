"use client";

import { useState } from "react";
import { Loader2, Plus, Trash2 } from "lucide-react";
import { startRegistration } from "@simplewebauthn/browser";

import { cn } from "@/lib/utils";

interface WebauthnKey {
  id: string;
  name: string;
  createdAt: string;
  lastUsedAt: string | null;
}

export function WebauthnSection({
  initialKeys,
}: {
  initialKeys: WebauthnKey[];
}) {
  const [keys, setKeys] = useState<WebauthnKey[] | null>(initialKeys);
  const [registering, setRegistering] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function refresh() {
    try {
      const res = await fetch("/api/auth/webauthn/keys", { cache: "no-store" });
      if (res.ok) {
        setKeys((await res.json()) as WebauthnKey[]);
      } else {
        setKeys([]);
      }
    } catch {
      setKeys([]);
    }
  }

  async function registerKey() {
    if (!window.PublicKeyCredential) {
      setError("Ваш браузер не поддерживает ключи доступа (passkeys).");
      return;
    }

    setError(null);
    setRegistering(true);
    try {
      const startRes = await fetch("/api/auth/webauthn/register/start", {
        method: "POST",
      });
      if (!startRes.ok) {
        const data = (await startRes.json().catch(() => ({}))) as {
          error?: string;
        };
        throw new Error(data.error ?? "Не удалось начать регистрацию ключа.");
      }
      const options = await startRes.json();
      const attestation = await startRegistration({ optionsJSON: options });

      const finishRes = await fetch("/api/auth/webauthn/register/finish", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(attestation),
      });
      if (!finishRes.ok) {
        const data = (await finishRes.json().catch(() => ({}))) as {
          error?: string;
        };
        throw new Error(data.error ?? "Регистрация ключа не удалась.");
      }

      await refresh();
    } catch (caught) {
      console.error(caught);
      setError(
        caught instanceof Error
          ? caught.message
          : "Не удалось зарегистрировать ключ.",
      );
    } finally {
      setRegistering(false);
    }
  }

  async function deleteKey(keyId: string) {
    if (!confirm("Удалить этот ключ аутентификации?")) return;
    setError(null);
    const res = await fetch(`/api/auth/webauthn/keys/${keyId}`, {
      method: "DELETE",
    });
    if (res.ok) {
      await refresh();
    } else {
      setError("Не удалось удалить ключ.");
    }
  }

  return (
    <section
      id="webauthn"
      aria-labelledby="webauthn-heading"
      className="scroll-mt-24 rounded-2xl border border-orange-100 bg-white p-6 shadow-sm"
    >
      <h2 id="webauthn-heading" className="font-display text-lg text-stone-900">
        Ключи доступа (Passkeys)
      </h2>
      <p className="mt-1 text-sm text-stone-600">
        Вход без пароля через Windows Hello, Touch ID, Face ID или ключ
        безопасности. Ключ привязан к этому сайту и не требует ввода кода.
      </p>

      <div className="mt-4 flex items-center gap-2">
        <button
          type="button"
          onClick={registerKey}
          disabled={registering}
          className={cn(
            "focus-ring inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-medium transition-colors disabled:opacity-60",
            registering
              ? "border-stone-200 bg-stone-100 text-stone-500"
              : "border-orange-500 bg-orange-500 text-white hover:bg-brand-hover",
          )}
        >
          {registering ? (
            <Loader2 size={16} className="animate-spin" aria-hidden />
          ) : (
            <Plus size={16} aria-hidden />
          )}
          {registering ? "Регистрация…" : "Добавить ключ"}
        </button>
      </div>

      {error && (
        <p role="alert" className="mt-3 text-sm text-red-700">
          {error}
        </p>
      )}

      {keys === null && (
        <p className="mt-4 text-sm text-stone-500">Загружаем список ключей…</p>
      )}

      {keys?.length === 0 && (
        <p className="mt-4 text-sm text-stone-500">
          Ключей доступа нет. Добавьте первый, чтобы входить без пароля.
        </p>
      )}

      {keys && keys.length > 0 && (
        <ul className="mt-4 space-y-2">
          {keys.map((key) => (
            <li
              key={key.id}
              className="flex items-center justify-between gap-3 rounded-xl border border-stone-100 bg-stone-50/60 p-3"
            >
              <div className="flex items-center gap-3">
                <Plus size={18} className="text-orange-500" aria-hidden />
                <div>
                  <p className="text-sm font-medium text-stone-900">
                    {key.name}
                  </p>
                  <p className="text-xs text-stone-500">
                    Создан {new Date(key.createdAt).toLocaleDateString("ru-RU")}
                    {key.lastUsedAt
                      ? ` · Использован ${new Date(key.lastUsedAt).toLocaleDateString("ru-RU")}`
                      : ""}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => deleteKey(key.id)}
                aria-label={`Удалить ключ ${key.name}`}
                className="focus-ring inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-xs font-medium text-stone-600 transition-colors hover:border-red-300 hover:bg-red-50 hover:text-red-700"
              >
                <Trash2 size={14} aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
