/**
 * Лимиты запросов с фиксированным окном.
 *
 * Счётчики лежат в PostgreSQL: на serverless-платформах и Cloudflare Workers
 * память у каждого инстанса своя, и лимит в Map легко обойти. Увеличение
 * атомарное (один INSERT … ON CONFLICT), гонок между инстансами нет.
 *
 * Если таблица недоступна (сбой БД, не применена миграция), работает
 * запасной счётчик в памяти: лимит слабее, но вход не ломается.
 */
import "server-only";

import { prisma } from "@/lib/db";

export interface RateLimitResult {
  success: boolean;
  /** Сколько запросов осталось в текущем окне */
  remaining: number;
  /** Через сколько миллисекунд окно сбросится */
  resetAfterMs: number;
}

const memory = new Map<string, { count: number; resetAt: number }>();

function memoryHit(key: string, windowMs: number): { count: number; resetAt: number } {
  const now = Date.now();
  if (memory.size > 5000) {
    for (const [k, v] of memory) if (v.resetAt <= now) memory.delete(k);
  }
  const current = memory.get(key);
  const next =
    current && current.resetAt > now
      ? { count: current.count + 1, resetAt: current.resetAt }
      : { count: 1, resetAt: now + windowMs };
  memory.set(key, next);
  return next;
}

async function databaseHit(
  key: string,
  windowMs: number,
): Promise<{ count: number; resetAt: number }> {
  const now = new Date();
  const resetAt = new Date(now.getTime() + windowMs);
  const rows = await prisma.$queryRaw<Array<{ count: number; resetAt: Date }>>`
    INSERT INTO "RateLimit" ("key", "count", "resetAt")
    VALUES (${key}, 1, ${resetAt})
    ON CONFLICT ("key") DO UPDATE SET
      "count" = CASE WHEN "RateLimit"."resetAt" <= ${now} THEN 1 ELSE "RateLimit"."count" + 1 END,
      "resetAt" = CASE WHEN "RateLimit"."resetAt" <= ${now} THEN ${resetAt} ELSE "RateLimit"."resetAt" END
    RETURNING "count", "resetAt"
  `;

  // Изредка убираем истёкшие окна, чтобы таблица не росла.
  if (Math.random() < 0.01) {
    await prisma.rateLimit.deleteMany({ where: { resetAt: { lt: now } } });
  }
  return { count: rows[0].count, resetAt: rows[0].resetAt.getTime() };
}

export async function rateLimit(
  key: string,
  limit: number,
  windowMs: number,
): Promise<RateLimitResult> {
  if (process.env.RATE_LIMIT_ENABLED === "false") {
    return { success: true, remaining: limit, resetAfterMs: 0 };
  }

  let hit: { count: number; resetAt: number };
  try {
    hit = await databaseHit(key.slice(0, 300), windowMs);
  } catch (error) {
    console.error("[rate-limit] БД недоступна, считаем в памяти", error);
    hit = memoryHit(key, windowMs);
  }

  return {
    success: hit.count <= limit,
    remaining: Math.max(0, limit - hit.count),
    resetAfterMs: Math.max(0, hit.resetAt - Date.now()),
  };
}

/** Ключ лимита для входа: по IP и по email (двойная защита). */
export function loginRateLimitKey(ip: string | null, email: string): string {
  return `login:${ip ?? "unknown"}:${email.toLowerCase()}`;
}
