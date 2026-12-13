"use client";

import { useState } from "react";
import Image from "next/image";

import { cn } from "@/lib/utils";

/**
 * Детерминированный «UUID» из строки — стабильный рандомный скин для ников,
 * которых нет в Mojang. Один и тот же пользователь всегда получает одну голову.
 */
function deterministicUuid(seed: string): string {
  let hash = 2166136261;
  let out = "";
  for (let round = 0; round < 4; round++) {
    for (let index = 0; index < seed.length; index++) {
      hash ^= seed.charCodeAt(index);
      hash = Math.imul(hash, 16777619);
    }
    out += (hash >>> 0).toString(16).padStart(8, "0");
  }
  return out.slice(0, 32);
}

/**
 * Аватар пользователя.
 *
 * Приоритет источников:
 *  1. сохранённая картинка (скин или OAuth-аватар);
 *  2. голова скина по нику профиля/Minecraft через mc-heads;
 *  3. детерминированный «рандомный» скин (ник не найден);
 *  4. инициалы, если все картинки недоступны.
 */
export function UserAvatar({
  name,
  username,
  image,
  size = 40,
  className,
}: {
  name?: string | null;
  username?: string | null;
  image?: string | null;
  size?: number;
  className?: string;
}) {
  // Счётчик неудачных изображений привязан к «личности» аватара: при смене
  // пользователя каскад начинается заново без setState в эффекте.
  const [failed, setFailed] = useState<Record<string, number>>({});

  const nick = (username ?? name ?? "").trim();
  const stored = image?.trim() || null;
  const identity = `${stored ?? ""}|${nick}`;
  const stage = failed[identity] ?? 0;

  const sources: Array<string | null> = [
    stored,
    nick ? `https://mc-heads.net/avatar/${encodeURIComponent(nick)}/${size}` : null,
    nick
      ? `https://crafatar.com/avatars/${deterministicUuid(nick)}?size=${size}&overlay`
      : null,
  ];
  const src = sources[stage] ?? null;

  const label = (name ?? username ?? "?").trim();
  const initials = label
    .split(/\s+/)
    .map((part) => part[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();

  if (src) {
    return (
      <Image
        src={src}
        alt={`Аватар ${label}`}
        width={size}
        height={size}
        // Аватары внешние и маленькие: отдаём как есть, без /_next/image.
        unoptimized
        onError={() =>
          setFailed((prev) => ({ ...prev, [identity]: (prev[identity] ?? 0) + 1 }))
        }
        className={cn("rounded-xl object-cover ring-1 ring-orange-100", className)}
      />
    );
  }

  return (
    <span
      aria-hidden
      style={{ width: size, height: size, fontSize: Math.max(11, size / 2.6) }}
      className={cn(
        "inline-flex items-center justify-center rounded-xl bg-gradient-to-br from-orange-400 to-amber-500 font-bold text-white ring-1 ring-orange-300",
        className,
      )}
    >
      {initials || "?"}
    </span>
  );
}
