-- AlterTable
ALTER TABLE "User"
  ADD COLUMN "loginStreak" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN "lastStreakClaimDate" VARCHAR(16);

-- CreateTable
CREATE TABLE "UserDailyMission" (
  "id" UUID NOT NULL DEFAULT uuid_generate_v4(),
  "userId" UUID NOT NULL,
  "dateKey" VARCHAR(16) NOT NULL,
  "missionKey" VARCHAR(64) NOT NULL,
  "target" INTEGER NOT NULL,
  "progress" INTEGER NOT NULL DEFAULT 0,
  "rewardGold" INTEGER NOT NULL,
  "rewardDiamonds" INTEGER NOT NULL DEFAULT 0,
  "claimedAt" TIMESTAMPTZ(3),
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "UserDailyMission_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "UserDailyMission_userId_dateKey_missionKey_key"
  ON "UserDailyMission"("userId", "dateKey", "missionKey");

-- CreateIndex
CREATE INDEX "UserDailyMission_userId_dateKey_idx"
  ON "UserDailyMission"("userId", "dateKey");

-- AddForeignKey
ALTER TABLE "UserDailyMission"
  ADD CONSTRAINT "UserDailyMission_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
