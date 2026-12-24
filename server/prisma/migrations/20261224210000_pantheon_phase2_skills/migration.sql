-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "SkillName" ADD VALUE 'lightningReflexes';
ALTER TYPE "SkillName" ADD VALUE 'bloodlust';
ALTER TYPE "SkillName" ADD VALUE 'ironWill';
ALTER TYPE "SkillName" ADD VALUE 'venomBlade';
ALTER TYPE "SkillName" ADD VALUE 'stoneSkin';
ALTER TYPE "SkillName" ADD VALUE 'packLeader';
ALTER TYPE "SkillName" ADD VALUE 'executioner';

