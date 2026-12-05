-- CreateTable
CREATE TABLE "ProductReel" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "productId" TEXT NOT NULL,
    "video" TEXT NOT NULL,
    "poster" TEXT,
    "title" TEXT,
    "creator" TEXT,
    "city" TEXT,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT "ProductReel_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
