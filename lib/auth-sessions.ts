/**
 * Учёт активных сессий для JWT-стратегии Auth.js.
 *
 * Auth.js с `session.strategy = "jwt"` не пишет в таблицу Session, поэтому
 * записи создаём сами при входе, а идентификатор храним в JWT-claim
 * `sessionId`. Проверка существования записи позволяет завершать сессии
 * кнопкой «Завершить», не дожидаясь истечения cookie.
 *
 * Все операции написаны отказоустойчиво: если миграция ещё не применена к
 * базе (нет колонок ipAddress/userAgent), сайт продолжает работать, а раздел
 * «Активные сессии» показывает честное сообщение вместо ошибки.
 */
import "server-only";

import { headers } from "next/headers";

import { ipFromHeaders } from "@/lib/client-ip";
import { prisma } from "@/lib/db";

export const AUTH_SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;

/** Короткий кэш проверки, чтобы не ходить в БД на каждый запрос. */
const VERIFY_CACHE_TTL_MS = 30 * 1000;
const verifyCache = new Map<string, { valid: boolean; until: number }>();

export interface AuthSessionRow {
  id: string;
  expires: Date;
  ipAddress: string | null;
  userAgent: string | null;
}

export interface AuthSessionList {
  sessions: AuthSessionRow[];
  /** База не готова (не применена миграция) — показываем подсказку. */
  unavailable: boolean;
}

async function requestMeta(): Promise<{ ipAddress: string | null; userAgent: string | null }> {
  try {
    const h = await headers();
    const ip = ipFromHeaders(h);
    const ua = h.get("user-agent");
    return {
      ipAddress: ip ? ip.slice(0, 64) : null,
      userAgent: ua ? ua.slice(0, 300) : null,
    };
  } catch {
    return { ipAddress: null, userAgent: null };
  }
}

/** Создаёт запись сессии для нового JWT. Возвращает id или null при сбое. */
export async function createAuthSession(userId: string): Promise<string | null> {
  try {
    const { ipAddress, userAgent } = await requestMeta();
    const id = crypto.randomUUID();
    const expires = new Date(Date.now() + AUTH_SESSION_TTL_MS);

    await prisma.session.create({
      data: { id, sessionToken: id, userId, expires, ipAddress, userAgent },
    });
    verifyCache.set(id, { valid: true, until: Date.now() + VERIFY_CACHE_TTL_MS });

    // Попутно чистим просроченные записи этого пользователя.
    void prisma.session
      .deleteMany({ where: { userId, expires: { lt: new Date() } } })
      .catch(() => undefined);

    return id;
  } catch (error) {
    // Не блокируем вход: сессии — вспомогательная функция.
    console.error("[auth-session] не удалось создать запись сессии", error);
    return null;
  }
}

/**
 * Проверяет, что сессия ещё не завершена.
 * При ошибке БД считаем сессию действующей (fail-open), чтобы сбой базы не
 * выкидывал всех пользователей из аккаунтов.
 */
export async function isAuthSessionActive(sessionId: string): Promise<boolean> {
  const cached = verifyCache.get(sessionId);
  if (cached && cached.until > Date.now()) return cached.valid;

  try {
    const row = await prisma.session.findUnique({
      where: { id: sessionId },
      select: { expires: true },
    });
    const valid = Boolean(row && row.expires.getTime() > Date.now());
    verifyCache.set(sessionId, { valid, until: Date.now() + VERIFY_CACHE_TTL_MS });
    return valid;
  } catch {
    return true;
  }
}

export async function listAuthSessions(userId: string): Promise<AuthSessionList> {
  try {
    const sessions = await prisma.session.findMany({
      where: { userId, expires: { gt: new Date() } },
      orderBy: { expires: "desc" },
      select: { id: true, expires: true, ipAddress: true, userAgent: true },
    });
    return { sessions, unavailable: false };
  } catch (error) {
    console.error("[auth-session] не удалось прочитать сессии", error);
    return { sessions: [], unavailable: true };
  }
}

/** Завершает одну сессию. Возвращает true, если запись удалена. */
export async function deleteAuthSession(userId: string, sessionId: string): Promise<boolean> {
  try {
    const result = await prisma.session.deleteMany({ where: { id: sessionId, userId } });
    verifyCache.set(sessionId, { valid: false, until: Date.now() + VERIFY_CACHE_TTL_MS });
    return result.count > 0;
  } catch (error) {
    console.error("[auth-session] не удалось завершить сессию", error);
    return false;
  }
}

/** Завершает все сессии пользователя, кроме keepSessionId, если он передан. */
export async function deleteAllAuthSessions(
  userId: string,
  keepSessionId?: string | null,
): Promise<void> {
  const where = { userId, ...(keepSessionId ? { NOT: { id: keepSessionId } } : {}) };
  try {
    const rows = await prisma.session.findMany({ where, select: { id: true } });
    for (const row of rows) {
      verifyCache.set(row.id, { valid: false, until: Date.now() + VERIFY_CACHE_TTL_MS });
    }
    await prisma.session.deleteMany({ where });
  } catch (error) {
    console.error("[auth-session] не удалось завершить все сессии", error);
  }
}
