-- AlterTable
ALTER TABLE "Order" ADD COLUMN "lastUtmCampaign" TEXT;
ALTER TABLE "Order" ADD COLUMN "lastUtmMedium" TEXT;
ALTER TABLE "Order" ADD COLUMN "lastUtmSource" TEXT;

-- CreateTable
CREATE TABLE "VisitorSession" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "sessionId" TEXT NOT NULL,
    "visitorId" TEXT,
    "customerId" TEXT,
    "firstSeen" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lastSeen" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "pageCount" INTEGER NOT NULL DEFAULT 0,
    "landingPage" TEXT,
    "currentPage" TEXT,
    "previousPage" TEXT,
    "referrer" TEXT,
    "utmSource" TEXT,
    "utmMedium" TEXT,
    "utmCampaign" TEXT,
    "utmContent" TEXT,
    "utmTerm" TEXT,
    "lastUtmSource" TEXT,
    "lastUtmMedium" TEXT,
    "lastUtmCampaign" TEXT,
    "clickIds" JSONB,
    "deviceType" TEXT,
    "browser" TEXT,
    "os" TEXT,
    "country" TEXT,
    "city" TEXT,
    "hasCart" BOOLEAN NOT NULL DEFAULT false,
    "cartItems" INTEGER NOT NULL DEFAULT 0,
    "cartValue" INTEGER NOT NULL DEFAULT 0,
    "inCheckout" BOOLEAN NOT NULL DEFAULT false,
    "ordered" BOOLEAN NOT NULL DEFAULT false,
    "orderId" TEXT,
    "consent" TEXT NOT NULL DEFAULT 'unknown'
);

-- CreateTable
CREATE TABLE "VisitorEvent" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "sessionId" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "page" TEXT,
    "productId" TEXT,
    "value" INTEGER,
    "meta" JSONB,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "AdInsight" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "platform" TEXT NOT NULL,
    "date" DATETIME NOT NULL,
    "campaign" TEXT,
    "adset" TEXT,
    "spend" INTEGER NOT NULL DEFAULT 0,
    "impressions" INTEGER NOT NULL DEFAULT 0,
    "clicks" INTEGER NOT NULL DEFAULT 0,
    "purchases" INTEGER NOT NULL DEFAULT 0,
    "revenue" INTEGER NOT NULL DEFAULT 0,
    "source" TEXT NOT NULL DEFAULT 'manual',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Cart" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "sessionToken" TEXT NOT NULL,
    "customerId" TEXT,
    "couponId" TEXT,
    "recoveryToken" TEXT,
    "recoveryStatus" TEXT NOT NULL DEFAULT 'none',
    "recoveredAt" DATETIME,
    "recoveredOrderId" TEXT,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Cart_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "Customer" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_Cart" ("couponId", "customerId", "id", "sessionToken", "updatedAt") SELECT "couponId", "customerId", "id", "sessionToken", "updatedAt" FROM "Cart";
DROP TABLE "Cart";
ALTER TABLE "new_Cart" RENAME TO "Cart";
CREATE UNIQUE INDEX "Cart_sessionToken_key" ON "Cart"("sessionToken");
CREATE UNIQUE INDEX "Cart_recoveryToken_key" ON "Cart"("recoveryToken");
CREATE TABLE "new_MarketingEvent" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "eventId" TEXT NOT NULL,
    "event" TEXT NOT NULL,
    "sessionId" TEXT,
    "orderId" TEXT,
    "productId" TEXT,
    "value" INTEGER,
    "currency" TEXT NOT NULL DEFAULT 'PKR',
    "utmSource" TEXT,
    "utmMedium" TEXT,
    "utmCampaign" TEXT,
    "utmContent" TEXT,
    "utmTerm" TEXT,
    "clickIds" JSONB,
    "landingPage" TEXT,
    "referrer" TEXT,
    "metaSent" BOOLEAN NOT NULL DEFAULT false,
    "forwarded" JSONB,
    "isTest" BOOLEAN NOT NULL DEFAULT false,
    "consent" TEXT NOT NULL DEFAULT 'unknown',
    "page" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
INSERT INTO "new_MarketingEvent" ("clickIds", "createdAt", "currency", "event", "eventId", "id", "landingPage", "metaSent", "orderId", "productId", "referrer", "sessionId", "utmCampaign", "utmContent", "utmMedium", "utmSource", "utmTerm", "value") SELECT "clickIds", "createdAt", "currency", "event", "eventId", "id", "landingPage", "metaSent", "orderId", "productId", "referrer", "sessionId", "utmCampaign", "utmContent", "utmMedium", "utmSource", "utmTerm", "value" FROM "MarketingEvent";
DROP TABLE "MarketingEvent";
ALTER TABLE "new_MarketingEvent" RENAME TO "MarketingEvent";
CREATE UNIQUE INDEX "MarketingEvent_eventId_key" ON "MarketingEvent"("eventId");
CREATE INDEX "MarketingEvent_event_createdAt_idx" ON "MarketingEvent"("event", "createdAt");
CREATE INDEX "MarketingEvent_utmSource_idx" ON "MarketingEvent"("utmSource");
CREATE INDEX "MarketingEvent_sessionId_idx" ON "MarketingEvent"("sessionId");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

-- CreateIndex
CREATE UNIQUE INDEX "VisitorSession_sessionId_key" ON "VisitorSession"("sessionId");

-- CreateIndex
CREATE INDEX "VisitorSession_lastSeen_idx" ON "VisitorSession"("lastSeen");

-- CreateIndex
CREATE INDEX "VisitorSession_visitorId_idx" ON "VisitorSession"("visitorId");

-- CreateIndex
CREATE INDEX "VisitorSession_utmSource_idx" ON "VisitorSession"("utmSource");

-- CreateIndex
CREATE INDEX "VisitorEvent_sessionId_createdAt_idx" ON "VisitorEvent"("sessionId", "createdAt");

-- CreateIndex
CREATE INDEX "VisitorEvent_type_createdAt_idx" ON "VisitorEvent"("type", "createdAt");

-- CreateIndex
CREATE INDEX "VisitorEvent_productId_idx" ON "VisitorEvent"("productId");

-- CreateIndex
CREATE INDEX "AdInsight_platform_date_idx" ON "AdInsight"("platform", "date");
