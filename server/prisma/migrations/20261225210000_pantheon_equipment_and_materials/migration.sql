CREATE TYPE "EquipmentSlot" AS ENUM ('armor', 'amulet', 'ring');

CREATE TABLE "BruteEquipmentItem" (
    "id" UUID NOT NULL DEFAULT uuid_generate_v4(),
    "bruteId" UUID NOT NULL,
    "slot" "EquipmentSlot" NOT NULL,
    "templateKey" VARCHAR(64) NOT NULL,
    "rarity" "ItemRarity" NOT NULL DEFAULT 'normal',
    "forgeLevel" INTEGER NOT NULL DEFAULT 0,
    "equipped" BOOLEAN NOT NULL DEFAULT false,
    "bonusStats" JSONB,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BruteEquipmentItem_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "BruteEquipmentItem_id_key" ON "BruteEquipmentItem"("id");
CREATE INDEX "BruteEquipmentItem_bruteId_slot_idx" ON "BruteEquipmentItem"("bruteId", "slot");

ALTER TABLE "BruteEquipmentItem"
    ADD CONSTRAINT "BruteEquipmentItem_bruteId_fkey"
    FOREIGN KEY ("bruteId") REFERENCES "Brute"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "UserCraftingMaterial" (
    "id" UUID NOT NULL DEFAULT uuid_generate_v4(),
    "userId" UUID NOT NULL,
    "materialKey" VARCHAR(64) NOT NULL,
    "amount" INTEGER NOT NULL DEFAULT 0,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "UserCraftingMaterial_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "UserCraftingMaterial_id_key" ON "UserCraftingMaterial"("id");
CREATE UNIQUE INDEX "UserCraftingMaterial_userId_materialKey_key" ON "UserCraftingMaterial"("userId", "materialKey");
CREATE INDEX "UserCraftingMaterial_userId_idx" ON "UserCraftingMaterial"("userId");

ALTER TABLE "UserCraftingMaterial"
    ADD CONSTRAINT "UserCraftingMaterial_userId_fkey"
    FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
