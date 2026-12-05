/*
  Warnings:

  - Added the required column `updatedAt` to the `RmaRequest` table without a default value. This is not possible if the table is not empty.

*/
-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_RmaRequest" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "rmaNumber" TEXT NOT NULL,
    "orderId" TEXT,
    "orderNumber" TEXT,
    "name" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "product" TEXT,
    "productId" TEXT,
    "qty" INTEGER NOT NULL DEFAULT 1,
    "reason" TEXT,
    "resolution" TEXT,
    "status" TEXT NOT NULL DEFAULT 'new',
    "condition" TEXT,
    "restockQty" INTEGER NOT NULL DEFAULT 0,
    "restockedAt" DATETIME,
    "receivedAt" DATETIME,
    "inspectedAt" DATETIME,
    "refundId" TEXT,
    "adminNotes" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);
INSERT INTO "new_RmaRequest" ("createdAt", "id", "name", "orderId", "orderNumber", "phone", "product", "reason", "resolution", "rmaNumber", "status") SELECT "createdAt", "id", "name", "orderId", "orderNumber", "phone", "product", "reason", "resolution", "rmaNumber", "status" FROM "RmaRequest";
DROP TABLE "RmaRequest";
ALTER TABLE "new_RmaRequest" RENAME TO "RmaRequest";
CREATE UNIQUE INDEX "RmaRequest_rmaNumber_key" ON "RmaRequest"("rmaNumber");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
