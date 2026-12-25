-- AlterTable
ALTER TABLE "BruteGodProgress" ADD COLUMN "unlockedNodeIds" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];
