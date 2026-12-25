-- CreateTable
CREATE TABLE "BruteWorkSession" (
  "id" UUID NOT NULL DEFAULT uuid_generate_v4(),
  "bruteId" UUID NOT NULL,
  "jobKey" VARCHAR(64) NOT NULL,
  "durationMinutes" INTEGER NOT NULL,
  "startedAt" TIMESTAMPTZ(3) NOT NULL,
  "endsAt" TIMESTAMPTZ(3) NOT NULL,
  "rewardGold" INTEGER NOT NULL,
  "claimedAt" TIMESTAMPTZ(3),
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "BruteWorkSession_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "BruteWorkSession_bruteId_claimedAt_idx"
  ON "BruteWorkSession"("bruteId", "claimedAt");

-- Enforce at most 1 active unclaimed AFK work session per brute
CREATE UNIQUE INDEX "BruteWorkSession_active_brute_key"
  ON "BruteWorkSession"("bruteId")
  WHERE "claimedAt" IS NULL;

-- AddForeignKey
ALTER TABLE "BruteWorkSession"
  ADD CONSTRAINT "BruteWorkSession_bruteId_fkey"
  FOREIGN KEY ("bruteId") REFERENCES "Brute"("id") ON DELETE CASCADE ON UPDATE CASCADE;
