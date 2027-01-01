/*
  Warnings:

  - You are about to drop the column `company` on the `Product` table. All the data in the column will be lost.
  - You are about to drop the column `contactComment` on the `Product` table. All the data in the column will be lost.
  - You are about to drop the column `dufferinComment` on the `Product` table. All the data in the column will be lost.
  - You are about to drop the column `qty` on the `Product` table. All the data in the column will be lost.
  - You are about to alter the column `costPrice` on the `Product` table. The data in that column could be lost. The data in that column will be cast from `DoublePrecision` to `Decimal(10,2)`.
  - You are about to alter the column `sellingPrice` on the `Product` table. The data in that column could be lost. The data in that column will be cast from `DoublePrecision` to `Decimal(10,2)`.
  - You are about to drop the `Transaction` table. If the table is not empty, all the data it contains will be lost.
  - A unique constraint covering the columns `[barcode]` on the table `Product` will be added. If there are existing duplicate values, this will fail.

*/
-- DropForeignKey
ALTER TABLE "Transaction" DROP CONSTRAINT "Transaction_productId_fkey";

-- AlterTable
ALTER TABLE "Product" DROP COLUMN "company",
DROP COLUMN "contactComment",
DROP COLUMN "dufferinComment",
DROP COLUMN "qty",
ADD COLUMN     "barcode" TEXT,
ADD COLUMN     "comment" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "displayOrder" INTEGER NOT NULL DEFAULT 0,
ALTER COLUMN "costPrice" SET DATA TYPE DECIMAL(10,2),
ALTER COLUMN "sellingPrice" SET DATA TYPE DECIMAL(10,2);

-- DropTable
DROP TABLE "Transaction";

-- CreateTable
CREATE TABLE "DailyCount" (
    "id" SERIAL NOT NULL,
    "date" DATE NOT NULL,
    "receivedQty" INTEGER,
    "leftoverQty" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "productId" INTEGER NOT NULL,

    CONSTRAINT "DailyCount_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "DailyCount_date_productId_key" ON "DailyCount"("date", "productId");

-- CreateIndex
CREATE UNIQUE INDEX "Product_barcode_key" ON "Product"("barcode");

-- AddForeignKey
ALTER TABLE "DailyCount" ADD CONSTRAINT "DailyCount_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
