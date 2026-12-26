-- CreateTable
CREATE TABLE "BruteSkillProgress" (
    "id" UUID NOT NULL DEFAULT uuid_generate_v4(),
    "bruteId" UUID NOT NULL,
    "skill" "SkillName" NOT NULL,
    "level" INTEGER NOT NULL DEFAULT 1,
    "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BruteSkillProgress_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "BruteSkillProgress_level_range" CHECK ("level" >= 1 AND "level" <= 3)
);

-- CreateIndex
CREATE UNIQUE INDEX "BruteSkillProgress_id_key" ON "BruteSkillProgress"("id");

-- CreateIndex
CREATE INDEX "BruteSkillProgress_bruteId_idx" ON "BruteSkillProgress"("bruteId");

-- CreateIndex
CREATE UNIQUE INDEX "BruteSkillProgress_bruteId_skill_key" ON "BruteSkillProgress"("bruteId", "skill");

-- AddForeignKey
ALTER TABLE "BruteSkillProgress" ADD CONSTRAINT "BruteSkillProgress_bruteId_fkey" FOREIGN KEY ("bruteId") REFERENCES "Brute"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Backfill existing owned skills clamped strictly to [1..3]
INSERT INTO "BruteSkillProgress" ("bruteId", "skill", "level", "updatedAt")
SELECT
    b."id",
    s.skill,
    LEAST(3, GREATEST(1, COUNT(*)::int)) AS level,
    CURRENT_TIMESTAMP
FROM "Brute" b,
     unnest(b."skills") AS s(skill)
GROUP BY b."id", s.skill
ON CONFLICT ("bruteId", "skill") DO NOTHING;
