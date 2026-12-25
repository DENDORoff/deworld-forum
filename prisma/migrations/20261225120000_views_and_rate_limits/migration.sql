-- CreateTable
CREATE TABLE "ViewHit" (
    "scope" TEXT NOT NULL,
    "viewerKey" TEXT NOT NULL,
    "viewedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ViewHit_pkey" PRIMARY KEY ("scope","viewerKey")
);

-- CreateTable
CREATE TABLE "SiteCounter" (
    "key" TEXT NOT NULL,
    "value" BIGINT NOT NULL DEFAULT 0,

    CONSTRAINT "SiteCounter_pkey" PRIMARY KEY ("key")
);

-- CreateTable
CREATE TABLE "RateLimit" (
    "key" TEXT NOT NULL,
    "count" INTEGER NOT NULL DEFAULT 0,
    "resetAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "RateLimit_pkey" PRIMARY KEY ("key")
);

-- CreateIndex
CREATE INDEX "ViewHit_viewedAt_idx" ON "ViewHit"("viewedAt");

-- CreateIndex
CREATE INDEX "RateLimit_resetAt_idx" ON "RateLimit"("resetAt");

-- Стартовое значение: известные посещения по дням, а не накрученные просмотры тем
INSERT INTO "SiteCounter" ("key", "value")
SELECT 'site_views', COUNT(*) FROM "DailyVisit"
ON CONFLICT ("key") DO NOTHING;
