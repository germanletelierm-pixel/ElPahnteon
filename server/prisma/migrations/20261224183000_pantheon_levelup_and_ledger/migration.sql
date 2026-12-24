-- CreateEnum
CREATE TYPE "CurrencyType" AS ENUM ('GOLD', 'DIAMONDS');

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "diamonds" INTEGER NOT NULL DEFAULT 0,
ALTER COLUMN "lang" SET DEFAULT 'es';

-- CreateTable
CREATE TABLE "CurrencyTransaction" (
    "id" UUID NOT NULL DEFAULT uuid_generate_v4(),
    "userId" UUID NOT NULL,
    "currency" "CurrencyType" NOT NULL,
    "amount" INTEGER NOT NULL,
    "balanceAfter" INTEGER NOT NULL,
    "reason" VARCHAR(128) NOT NULL,
    "metadata" JSONB,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CurrencyTransaction_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LevelUpOffer" (
    "id" UUID NOT NULL DEFAULT uuid_generate_v4(),
    "bruteId" UUID NOT NULL,
    "targetLevel" INTEGER NOT NULL,
    "resets" INTEGER NOT NULL DEFAULT 0,
    "options" JSONB NOT NULL,
    "goldRerollsUsed" INTEGER NOT NULL DEFAULT 0,
    "diamondRerollsUsed" INTEGER NOT NULL DEFAULT 0,
    "consumedAt" TIMESTAMPTZ(3),
    "chosenOptionIndex" INTEGER,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "LevelUpOffer_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "CurrencyTransaction_id_key" ON "CurrencyTransaction"("id");

-- CreateIndex
CREATE INDEX "CurrencyTransaction_userId_createdAt_idx" ON "CurrencyTransaction"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "CurrencyTransaction_reason_idx" ON "CurrencyTransaction"("reason");

-- CreateIndex
CREATE UNIQUE INDEX "LevelUpOffer_id_key" ON "LevelUpOffer"("id");

-- CreateIndex
CREATE INDEX "LevelUpOffer_bruteId_consumedAt_idx" ON "LevelUpOffer"("bruteId", "consumedAt");

-- CreateIndex
CREATE UNIQUE INDEX "LevelUpOffer_bruteId_targetLevel_resets_key" ON "LevelUpOffer"("bruteId", "targetLevel", "resets");

-- AddForeignKey
ALTER TABLE "CurrencyTransaction" ADD CONSTRAINT "CurrencyTransaction_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LevelUpOffer" ADD CONSTRAINT "LevelUpOffer_bruteId_fkey" FOREIGN KEY ("bruteId") REFERENCES "Brute"("id") ON DELETE CASCADE ON UPDATE CASCADE;
