-- AlterTable
ALTER TABLE "Order" ADD COLUMN "clickIds" JSONB;
ALTER TABLE "Order" ADD COLUMN "landingPage" TEXT;
ALTER TABLE "Order" ADD COLUMN "referrer" TEXT;
ALTER TABLE "Order" ADD COLUMN "utmCampaign" TEXT;
ALTER TABLE "Order" ADD COLUMN "utmContent" TEXT;
ALTER TABLE "Order" ADD COLUMN "utmMedium" TEXT;
ALTER TABLE "Order" ADD COLUMN "utmSource" TEXT;
ALTER TABLE "Order" ADD COLUMN "utmTerm" TEXT;

-- CreateTable
CREATE TABLE "MarketingEvent" (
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
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateIndex
CREATE UNIQUE INDEX "MarketingEvent_eventId_key" ON "MarketingEvent"("eventId");
