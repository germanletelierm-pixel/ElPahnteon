-- AlterTable
ALTER TABLE "Brute" ADD COLUMN     "lastFightAt" TIMESTAMPTZ(3),
ADD COLUMN     "weaponBelt" "WeaponName"[] DEFAULT ARRAY[]::"WeaponName"[];

-- CreateTable
CREATE TABLE "BrutePet" (
    "id" UUID NOT NULL DEFAULT uuid_generate_v4(),
    "bruteId" UUID NOT NULL,
    "pet" "PetName" NOT NULL,
    "level" INTEGER NOT NULL DEFAULT 1,
    "xp" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "BrutePet_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "BrutePet_id_key" ON "BrutePet"("id");

-- CreateIndex
CREATE INDEX "BrutePet_bruteId_idx" ON "BrutePet"("bruteId");

-- CreateIndex
CREATE UNIQUE INDEX "BrutePet_bruteId_pet_key" ON "BrutePet"("bruteId", "pet");

-- AddForeignKey
ALTER TABLE "BrutePet" ADD CONSTRAINT "BrutePet_bruteId_fkey" FOREIGN KEY ("bruteId") REFERENCES "Brute"("id") ON DELETE CASCADE ON UPDATE CASCADE;
