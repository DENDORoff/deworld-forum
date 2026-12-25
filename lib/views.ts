/**
 * Просмотры тем и общий счётчик сайта.
 *
 * Просмотр засчитывается один раз за окно на посетителя, поэтому обновление
 * страницы счётчик не двигает. Гость определяется HMAC от IP и браузера с
 * солью текущих суток: cookie не ставится, исходный IP не сохраняется, а
 * сопоставить посетителя между днями нельзя.
 */
import "server-only";

import { createHmac } from "node:crypto";

import { prisma } from "@/lib/db";

const TOPIC_WINDOW_MS = 24 * 60 * 60 * 1000;
const PAGE_WINDOW_MS = 30 * 60 * 1000;
const SITE_VIEWS_KEY = "site_views";

const BOT_RE = /bot|crawl|spider|slurp|preview|headless|lighthouse|curl|wget|python|axios|node-fetch/i;

export function isBot(userAgent: string | null): boolean {
  return !userAgent || BOT_RE.test(userAgent);
}

export function viewerKey(
  userId: string | null | undefined,
  ip: string | null,
  userAgent: string | null,
): string {
  if (userId) return `u:${userId}`;
  const day = new Date().toISOString().slice(0, 10);
  const digest = createHmac("sha256", process.env.AUTH_SECRET ?? "dev")
    .update(`${day}|${ip ?? "unknown"}|${userAgent ?? ""}`)
    .digest("base64url");
  return `g:${digest}`;
}

/** true, если посетитель ещё не засчитан в этом окне. Одна атомарная операция. */
async function claim(scope: string, viewer: string, windowMs: number): Promise<boolean> {
  const now = new Date();
  const threshold = new Date(now.getTime() - windowMs);
  const claimed = await prisma.$executeRaw`
    INSERT INTO "ViewHit" ("scope", "viewerKey", "viewedAt")
    VALUES (${scope}, ${viewer}, ${now})
    ON CONFLICT ("scope", "viewerKey") DO UPDATE SET "viewedAt" = ${now}
    WHERE "ViewHit"."viewedAt" < ${threshold}
  `;
  return claimed > 0;
}

export async function recordPageView(path: string, viewer: string): Promise<void> {
  if (!(await claim(`page:${path}`, viewer, PAGE_WINDOW_MS))) return;
  await prisma.$executeRaw`
    INSERT INTO "SiteCounter" ("key", "value") VALUES (${SITE_VIEWS_KEY}, 1)
    ON CONFLICT ("key") DO UPDATE SET "value" = "SiteCounter"."value" + 1
  `;

  // Старше самого длинного окна записи не нужны.
  if (Math.random() < 0.01) {
    await prisma.viewHit.deleteMany({
      where: { viewedAt: { lt: new Date(Date.now() - 2 * TOPIC_WINDOW_MS) } },
    });
  }
}

/** Просмотр темы. Автор свою тему не накручивает. */
export async function recordTopicView(
  slug: string,
  viewer: string,
  userId: string | null | undefined,
): Promise<void> {
  const topic = await prisma.topic.findUnique({
    where: { slug },
    select: { id: true, authorId: true },
  });
  if (!topic || topic.authorId === userId) return;
  if (!(await claim(`topic:${topic.id}`, viewer, TOPIC_WINDOW_MS))) return;
  // Raw-запрос, чтобы просмотр не менял updatedAt темы.
  await prisma.$executeRaw`UPDATE "Topic" SET "views" = "views" + 1 WHERE "id" = ${topic.id}`;
}

/** Общий счётчик просмотров; null, если таблица ещё не создана. */
export async function getSiteViews(): Promise<number | null> {
  try {
    const row = await prisma.siteCounter.findUnique({ where: { key: SITE_VIEWS_KEY } });
    return row ? Number(row.value) : 0;
  } catch (error) {
    console.error("[views] счётчик сайта недоступен", error);
    return null;
  }
}
