import "server-only";

import { randomInt } from "node:crypto";

import { prisma } from "@/lib/db";
import { slugifyOrFallback } from "@/lib/translit";

/** Свободный логин для аккаунта, созданного через соцсеть. */
export async function uniqueUsername(source: string | null | undefined): Promise<string> {
  const slug = slugifyOrFallback(source ?? "", "player").replace(/-/g, "_").slice(0, 18);
  const base = slug.length >= 3 ? slug : `player_${slug}`;
  for (let attempt = 0; attempt < 10; attempt++) {
    const candidate = attempt === 0 ? base : `${base}_${randomInt(1000, 99999)}`;
    const taken = await prisma.user.findUnique({
      where: { username: candidate },
      select: { id: true },
    });
    if (!taken) return candidate;
  }
  return `player_${Date.now().toString(36)}`;
}
