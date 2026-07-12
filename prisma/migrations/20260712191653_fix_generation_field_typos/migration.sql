/*
  Warnings:

  - You are about to drop the column `r20ObjectKey` on the `Generation` table. All the data in the column will be lost.
  - You are about to drop the column `repitionPenalty` on the `Generation` table. All the data in the column will be lost.
  - Added the required column `repetitionPenalty` to the `Generation` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "Generation" DROP COLUMN "r20ObjectKey",
DROP COLUMN "repitionPenalty",
ADD COLUMN     "r2ObjectKey" TEXT,
ADD COLUMN     "repetitionPenalty" DOUBLE PRECISION NOT NULL;
