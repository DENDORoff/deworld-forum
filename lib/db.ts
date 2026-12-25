import "server-only";

import { PrismaPg } from "@prisma/adapter-pg";

import { PrismaClient } from "@/generated/prisma/client";

/** Cloudflare Workers: сокет, открытый в одном запросе, нельзя использовать в другом. */
const isWorkers =
  typeof navigator !== "undefined" && navigator.userAgent === "Cloudflare-Workers";

function createPrismaClient(): PrismaClient {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error(
      "DATABASE_URL не задан. Скопируйте .env.example в .env и укажите строку подключения к PostgreSQL (Neon в production).",
    );
  }
  return new PrismaClient({
    adapter: new PrismaPg({ connectionString, ...(isWorkers ? { maxUses: 1 } : {}) }),
  });
}

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };
const perRequest = new WeakMap<object, PrismaClient>();

/** Контекст текущего запроса, который OpenNext кладёт в globalThis (AsyncLocalStorage). */
function requestContext(): object | null {
  const context = (globalThis as Record<symbol, unknown>)[
    Symbol.for("__cloudflare-context__")
  ] as { ctx?: object } | undefined;
  return context?.ctx ?? null;
}

function currentClient(): PrismaClient {
  if (!isWorkers) return (globalForPrisma.prisma ??= createPrismaClient());

  const context = requestContext();
  if (!context) return createPrismaClient();
  let client = perRequest.get(context);
  if (!client) {
    client = createPrismaClient();
    perRequest.set(context, client);
  }
  return client;
}

/**
 * Единая точка доступа к БД. На Node это обычный синглтон, на Workers —
 * отдельный клиент на каждый запрос; остальному коду разница не видна.
 */
export const prisma = new Proxy({} as PrismaClient, {
  get(_target, property) {
    const client = currentClient();
    const value = Reflect.get(client, property, client);
    return typeof value === "function" ? value.bind(client) : value;
  },
});
