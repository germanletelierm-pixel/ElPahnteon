-- AlterTable
ALTER TABLE "User"
  ADD COLUMN "activeCellTheme" VARCHAR(64) NOT NULL DEFAULT 'classic_colosseum',
  ADD COLUMN "unlockedCellThemes" TEXT[] NOT NULL DEFAULT ARRAY['classic_colosseum', 'sunset_arena']::TEXT[];
