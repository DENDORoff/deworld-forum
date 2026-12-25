/**
 * Учёт просмотров. Вызывается из браузера после открытия страницы, поэтому
 * предзагрузка ссылок и большинство ботов в счётчик не попадают.
 */
import { connection, NextResponse } from "next/server";

import { auth } from "@/auth";
import { rateLimit } from "@/lib/rate-limit";
import { ipFromHeaders } from "@/lib/client-ip";
import { getSiteViews, isBot, recordPageView, recordTopicView, viewerKey } from "@/lib/views";

const TOPIC_PATH = /^\/forum\/topic\/([a-z0-9-]{1,120})$/;
/** Только реальные разделы сайта: выдуманными путями счётчик не накрутить. */
const KNOWN_PATH =
  /^\/$|^\/(premium|signin|signup|forgot|notifications|settings|profile)$|^\/forum(\/[a-z0-9-]{1,64})?$|^\/legal\/[a-z]{1,20}$|^\/profile\/[A-Za-z0-9_]{3,24}$/;

export async function GET() {
  await connection();
  return NextResponse.json(
    { views: await getSiteViews() },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}

export async function POST(request: Request) {
  await connection();
  const userAgent = request.headers.get("user-agent");
  const site = request.headers.get("sec-fetch-site");
  if (isBot(userAgent) || (site && site !== "same-origin")) {
    return new NextResponse(null, { status: 204 });
  }

  const body = (await request.json().catch(() => null)) as { path?: unknown } | null;
  const path = typeof body?.path === "string" ? body.path : "";
  const topic = TOPIC_PATH.exec(path);
  if (!topic && !KNOWN_PATH.test(path)) {
    return NextResponse.json({ error: "Некорректный путь" }, { status: 400 });
  }

  const session = await auth();
  const userId = session?.user?.id ?? null;
  const ip = ipFromHeaders(request.headers);
  const viewer = viewerKey(userId, ip, userAgent);

  const limit = await rateLimit(`views:${viewer}`, 120, 60 * 60 * 1000);
  if (!limit.success) return new NextResponse(null, { status: 204 });

  try {
    await recordPageView(path, viewer);
    if (topic) await recordTopicView(topic[1], viewer, userId);
  } catch (error) {
    console.error("[views] не удалось записать просмотр", error);
  }
  return new NextResponse(null, { status: 204 });
}
