/*
  Warnings:

  - You are about to drop the column `userId` on the `Verification` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[email]` on the table `Verification` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `email` to the `Verification` table without a default value. This is not possible if the table is not empty.
  - Added the required column `password` to the `Verification` table without a default value. This is not possible if the table is not empty.

*/
-- DropForeignKey
ALTER TABLE "Verification" DROP CONSTRAINT "Verification_userId_fkey";

-- AlterTable
ALTER TABLE "Verification" DROP COLUMN "userId",
ADD COLUMN     "email" TEXT NOT NULL,
ADD COLUMN     "name" TEXT,
ADD COLUMN     "password" TEXT NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "Verification_email_key" ON "Verification"("email");
