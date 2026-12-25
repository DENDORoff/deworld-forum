import type { NextConfig } from "next";

/** Сборка под Cloudflare Workers: npm run cf:build */
const forWorkers = process.env.DEPLOY_TARGET === "cloudflare";

const isDev = process.env.NODE_ENV === "development";

// CSP без nonce: страницы частично статические, поэтому inline-скрипты Next.js
// должны быть разрешены. Nonce потребовал бы рендерить всё динамически.
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline' https://challenges.cloudflare.com https://telegram.org${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
  "font-src 'self' data:",
  "connect-src 'self' https://challenges.cloudflare.com",
  "media-src 'self'",
  "frame-src 'self' https://www.youtube-nocookie.com https://www.youtube.com https://discord.com https://challenges.cloudflare.com https://oauth.telegram.org",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  ...(isDev ? [] : ["upgrade-insecure-requests"]),
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  { key: "Strict-Transport-Security", value: "max-age=31536000" },
];

const nextConfig: NextConfig = {
  // Адаптер Cloudflare пока не умеет дорендеривать PPR-страницы (React #419):
  // https://github.com/opennextjs/opennextjs-cloudflare/pull/1318
  // Поэтому там обычный серверный рендер, а «use cache» включён отдельно.
  ...(forWorkers
    ? { experimental: { useCache: true } }
    : { cacheComponents: true, partialPrefetching: true }),
  // Workers запрещают компилировать WASM на лету, поэтому Prisma там своя.
  turbopack: forWorkers
    ? { resolveAlias: { "@/generated/prisma/client": "./generated/prisma-worker/client" } }
    : {},
  // Инструменты сборки и движки чужих СУБД серверу не нужны (−40 МБ).
  outputFileTracingExcludes: {
    "/**": [
      "node_modules/prisma/**",
      "node_modules/@prisma/{engines,dev,studio-core,fetch-engine,get-platform}/**",
      "node_modules/@electric-sql/**",
      "node_modules/@prisma/client/runtime/*.{mysql,sqlite,sqlserver,cockroachdb}.*",
      "node_modules/@prisma/client/runtime/*.wasm*",
      "node_modules/{typescript,wrangler,workerd,miniflare,esbuild,@esbuild,@opennextjs}/**",
    ],
  },
  // Современные форматы для локальных картинок: Next отдаёт AVIF/WebP
  // с фолбэком на исходный файл. Внешние аватары идут unoptimized.
  images: {
    formats: ["image/avif", "image/webp"],
  },
  poweredByHeader: false,
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;