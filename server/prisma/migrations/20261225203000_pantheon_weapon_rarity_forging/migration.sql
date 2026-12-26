CREATE TYPE "ItemRarity" AS ENUM ('normal', 'rare', 'epic', 'legendary', 'mythic');

CREATE TABLE "BruteWeaponItem" (
    "id" UUID NOT NULL DEFAULT uuid_generate_v4(),
    "bruteId" UUID NOT NULL,
    "weapon" "WeaponName" NOT NULL,
    "rarity" "ItemRarity" NOT NULL DEFAULT 'normal',
    "forgeLevel" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BruteWeaponItem_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "BruteWeaponItem_id_key" ON "BruteWeaponItem"("id");
CREATE UNIQUE INDEX "BruteWeaponItem_bruteId_weapon_key" ON "BruteWeaponItem"("bruteId", "weapon");
CREATE INDEX "BruteWeaponItem_bruteId_idx" ON "BruteWeaponItem"("bruteId");

ALTER TABLE "BruteWeaponItem"
    ADD CONSTRAINT "BruteWeaponItem_bruteId_fkey"
    FOREIGN KEY ("bruteId") REFERENCES "Brute"("id") ON DELETE CASCADE ON UPDATE CASCADE;

INSERT INTO "BruteWeaponItem" ("bruteId", "weapon", "rarity", "forgeLevel")
SELECT DISTINCT
    b."id",
    w.weapon,
    CASE w.weapon::text
        WHEN 'fryingPan' THEN 'mythic'::"ItemRarity"
        WHEN 'keyboard' THEN 'mythic'::"ItemRarity"
        WHEN 'leek' THEN 'mythic'::"ItemRarity"
        WHEN 'mug' THEN 'mythic'::"ItemRarity"
        WHEN 'noodleBowl' THEN 'mythic'::"ItemRarity"
        WHEN 'piopio' THEN 'mythic'::"ItemRarity"
        WHEN 'racquet' THEN 'mythic'::"ItemRarity"
        WHEN 'trombone' THEN 'mythic'::"ItemRarity"
        WHEN 'axe' THEN 'legendary'::"ItemRarity"
        WHEN 'whip' THEN 'legendary'::"ItemRarity"
        WHEN 'fan' THEN 'legendary'::"ItemRarity"
        WHEN 'halbard' THEN 'legendary'::"ItemRarity"
        WHEN 'morningStar' THEN 'epic'::"ItemRarity"
        WHEN 'sai' THEN 'epic'::"ItemRarity"
        WHEN 'scimitar' THEN 'epic'::"ItemRarity"
        WHEN 'flail' THEN 'epic'::"ItemRarity"
        WHEN 'sword' THEN 'epic'::"ItemRarity"
        WHEN 'mammothBone' THEN 'rare'::"ItemRarity"
        WHEN 'trident' THEN 'rare'::"ItemRarity"
        WHEN 'shuriken' THEN 'rare'::"ItemRarity"
        ELSE 'normal'::"ItemRarity"
    END,
    0
FROM "Brute" b
CROSS JOIN LATERAL unnest(b."weapons") AS w(weapon)
ON CONFLICT ("bruteId", "weapon") DO NOTHING;
