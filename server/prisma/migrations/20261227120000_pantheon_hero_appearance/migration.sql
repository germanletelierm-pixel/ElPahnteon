-- CH-1: Add optional modular hero appearance JSON column to Brute
ALTER TABLE "Brute" ADD COLUMN IF NOT EXISTS "heroAppearance" JSONB;
