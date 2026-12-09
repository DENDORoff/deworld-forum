"use client";

import { useEffect, useState } from "react";
import { Loader2, Plus, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";

interface WebauthnKey {
  id: string;
  name: string;
  createdAt: string;
  lastUsedAt: string | null;
}

export function WebauthnSection() {
  const [keys, setKeys] = useState<WebauthnKey[]>([]);
  const [loading, setLoading] = useState(false);
  const [registering, setRegistering] = useState(false);

  useEffect(() => {
    fetchKeys();
  }, []);

  async function fetchKeys() {
    const res = await fetch("/api/auth/webauthn/keys", { cache: "no-store" });
    if (res.ok) {
      setKeys((await res.json()) as WebauthnKey[]);
    }
  }

  async function registerKey() {
    if (!navigator.credentials || !("create" in navigator.credentials)) {
      alert("Ваш браузер не поддерживает passkeys.");
      return;
    }

    setRegistering(true);
    try {
      // Шаг 1: получить challenge
      const startRes = await fetch("/api/auth/webauthn/register/start", {
        method: "POST",
      });
      if (!startRes.ok) throw new Error("Не удалось начать регистрацию");
      const options = await startRes.json();

      // Преобразуем options для браузера
      const publicKey = {
        ...options,
        challenge: base64urlToBytes(options.challenge),
        user: {
          ...options.user,
          id: base64urlToBytes(options.user.id),
        },
      };

      // Шаг 2: создать ключ в браузере
      const credential = (await navigator.credentials.create({
        publicKey,
      })) as Credential;

      if (!credential) throw new Error("Ключ не был создан");

      const response = (credential as any).response as AuthenticatorAttestationResponse;

      // Шаг 3: отправить на сервер для проверки
      const finishRes = await fetch("/api/auth/webauthn/register/finish", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: (credential as any).id,
          rawId: base64urlEncode(new Uint8Array((credential as any).rawId)),
          response: {
            attestationObject: base64urlEncode(
              new Uint8Array(response.attestationObject),
            ),
            clientDataJSON: base64urlEncode(new Uint8Array(response.clientDataJSON)),
          },
          type: (credential as any).type,
        }),
      });

      if (!finishRes.ok) throw new Error("Регистрация не удалась");

      setRegistering(false);
      await fetchKeys();
    } catch (error) {
      console.error(error);
      setRegistering(false);
      alert("Не удалось зарегистрировать ключ.");
    }
  }

  async function deleteKey(keyId: string) {
    if (!confirm("Удалить этот ключ аутентификации?")) return;
    const res = await fetch(`/api/auth/webauthn/keys/${keyId}`, {
      method: "DELETE",
    });
    if (res.ok) {
      await fetchKeys();
    } else {
      alert("Не удалось удалить ключ.");
    }
  }

  return (
    <section id="webauthn" aria-labelledby="webauthn-heading" className="scroll-mt-24 rounded-2xl border border-orange-100 bg-white p-6 shadow-sm dark:border-stone-700 dark:bg-stone-900/40">
      <h2 id="webauthn-heading" className="font-display text-lg text-stone-900 dark:text-stone-100">
        Ключи аутентификации (Passkeys)
      </h2>
      <p className="mt-1 text-sm text-stone-600 dark:text-stone-400">
        Вход без пароля через Windows Hello, Touch ID, Face ID или ключ безопасности.
      </p>

      <div className="mt-4 flex items-center gap-2">
        <button
          onClick={registerKey}
          disabled={registering || loading}
          className={cn(
            "focus-ring inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-medium transition-colors disabled:opacity-60",
            registering || loading
              ? "border-stone-200 bg-stone-100 text-stone-500 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-400"
              : "border-orange-500 bg-orange-500 text-white hover:bg-orange-600",
          )}
        >
          {registering ? (
            <Loader2 size={16} className="animate-spin" />
          ) : (
            <Plus size={16} />
          )}
          {registering ? "Регистрация…" : "Добавить ключ"}
        </button>
      </div>

      {keys.length === 0 && (
        <p className="mt-4 text-sm text-stone-500 dark:text-stone-400">
          Ключей аутентификации нет. Добавьте первый, чтобы входить без пароля.
        </p>
      )}

      {keys.length > 0 && (
        <ul className="mt-4 space-y-2">
          {keys.map((key) => (
            <li
              key={key.id}
              className="flex items-center justify-between gap-3 rounded-xl border border-stone-100 bg-white p-3 dark:border-stone-700 dark:bg-stone-900/40"
            >
              <div className="flex items-center gap-3">
                <Plus size={18} className="text-orange-500" aria-hidden />
                <div>
                  <p className="text-sm font-medium text-stone-900 dark:text-stone-100">
                    {key.name}
                  </p>
                  <p className="text-xs text-stone-500 dark:text-stone-400">
                    Создан {new Date(key.createdAt).toLocaleDateString("ru-RU")}{" "}
                    {key.lastUsedAt ? `· Использован ${new Date(key.lastUsedAt).toLocaleDateString("ru-RU")}` : ""}
                  </p>
                </div>
              </div>
              <button
                onClick={() => deleteKey(key.id)}
                className="focus-ring inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-xs font-medium text-stone-600 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-200 transition-colors hover:bg-red-50 hover:text-red-700 dark:hover:bg-red-900/20"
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

// Helper: base64url → Uint8Array
function base64urlToBytes(input: string): Uint8Array {
  const base64 = input.replace(/-/g, "+").replace(/_/g, "/");
  const bin = atob(base64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

// Helper: Uint8Array → base64url
function base64urlEncode(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.byteLength; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
