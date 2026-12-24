-- CreateEnum
CREATE TYPE "GodName" AS ENUM ('zeus', 'ares', 'gaia', 'apollo', 'hades', 'athena', 'poseidon');

-- AlterTable
ALTER TABLE "Brute" ADD COLUMN     "activeGod" "GodName",
ADD COLUMN     "fallenGodRitualWins" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "isFallenGod" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "isGodState" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "lastActiveAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "supremeSkill" TEXT;

-- CreateTable
CREATE TABLE "BruteGodProgress" (
    "id" UUID NOT NULL DEFAULT uuid_generate_v4(),
    "bruteId" UUID NOT NULL,
    "god" "GodName" NOT NULL,
    "level" INTEGER NOT NULL DEFAULT 0,
    "completedAt" TIMESTAMPTZ(3),
    "order" INTEGER NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "BruteGodProgress_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "BruteGodProgress_id_key" ON "BruteGodProgress"("id");

-- CreateIndex
CREATE INDEX "BruteGodProgress_bruteId_order_idx" ON "BruteGodProgress"("bruteId", "order");

-- CreateIndex
CREATE UNIQUE INDEX "BruteGodProgress_bruteId_god_key" ON "BruteGodProgress"("bruteId", "god");

-- AddForeignKey
ALTER TABLE "BruteGodProgress" ADD CONSTRAINT "BruteGodProgress_bruteId_fkey" FOREIGN KEY ("bruteId") REFERENCES "Brute"("id") ON DELETE CASCADE ON UPDATE CASCADE;

