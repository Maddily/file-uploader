/*
  Warnings:

  - You are about to alter the column `size` on the `File` table. The data in that column could be lost. The data in that column will be cast from `DoublePrecision` to `Integer`.
  - You are about to alter the column `size` on the `Folder` table. The data in that column could be lost. The data in that column will be cast from `DoublePrecision` to `BigInt`.

*/
-- AlterTable
ALTER TABLE "File" ALTER COLUMN "size" SET DATA TYPE INTEGER;

-- AlterTable
ALTER TABLE "Folder" ALTER COLUMN "size" SET DATA TYPE BIGINT;
