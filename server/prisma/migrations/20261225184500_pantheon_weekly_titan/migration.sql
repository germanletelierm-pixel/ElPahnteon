-- CreateTable
CREATE TABLE "WeeklyTitan" (
  "id" UUID NOT NULL DEFAULT uuid_generate_v4(),
  "weekKey" VARCHAR(16) NOT NULL,
  "name" VARCHAR(128) NOT NULL,
  "themeGod" "GodName" NOT NULL,
  "maxHp" BIGINT NOT NULL,
  "currentHp" BIGINT NOT NULL,
  "defeatedAt" TIMESTAMPTZ(3),
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "WeeklyTitan_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WeeklyTitanAttempt" (
  "id" UUID NOT NULL DEFAULT uuid_generate_v4(),
  "titanId" UUID NOT NULL,
  "bruteId" UUID NOT NULL,
  "damage" INTEGER NOT NULL,
  "fightId" UUID,
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "WeeklyTitanAttempt_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WeeklyTitanMilestoneClaim" (
  "titanId" UUID NOT NULL,
  "userId" UUID NOT NULL,
  "milestone" INTEGER NOT NULL,
  "claimedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "WeeklyTitanMilestoneClaim_pkey" PRIMARY KEY ("titanId", "userId", "milestone")
);

-- CreateIndex
CREATE UNIQUE INDEX "WeeklyTitan_weekKey_key" ON "WeeklyTitan"("weekKey");

-- CreateIndex
CREATE INDEX "WeeklyTitanAttempt_titanId_bruteId_createdAt_idx"
  ON "WeeklyTitanAttempt"("titanId", "bruteId", "createdAt");

-- CreateIndex
CREATE INDEX "WeeklyTitanAttempt_titanId_damage_idx"
  ON "WeeklyTitanAttempt"("titanId", "damage");

-- CreateIndex
CREATE INDEX "WeeklyTitanMilestoneClaim_userId_idx"
  ON "WeeklyTitanMilestoneClaim"("userId");

-- AddForeignKey
ALTER TABLE "WeeklyTitanAttempt"
  ADD CONSTRAINT "WeeklyTitanAttempt_titanId_fkey"
  FOREIGN KEY ("titanId") REFERENCES "WeeklyTitan"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WeeklyTitanAttempt"
  ADD CONSTRAINT "WeeklyTitanAttempt_bruteId_fkey"
  FOREIGN KEY ("bruteId") REFERENCES "Brute"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WeeklyTitanMilestoneClaim"
  ADD CONSTRAINT "WeeklyTitanMilestoneClaim_titanId_fkey"
  FOREIGN KEY ("titanId") REFERENCES "WeeklyTitan"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WeeklyTitanMilestoneClaim"
  ADD CONSTRAINT "WeeklyTitanMilestoneClaim_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
