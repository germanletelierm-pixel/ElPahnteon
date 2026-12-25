-- AlterTable
ALTER TABLE "Brute"
  ADD COLUMN "rankedRating" INTEGER NOT NULL DEFAULT 1000,
  ADD COLUMN "rankedWins" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN "rankedLosses" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN "rankedPeakRating" INTEGER NOT NULL DEFAULT 1000,
  ADD COLUMN "equippedTitle" VARCHAR(64),
  ADD COLUMN "unlockedTitles" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];

-- CreateIndex
CREATE INDEX "Brute_deletedAt_rankedRating_idx" ON "Brute"("deletedAt", "rankedRating" DESC);
