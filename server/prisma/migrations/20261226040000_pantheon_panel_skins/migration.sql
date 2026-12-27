-- VP-2: Switchable UI panel skins (classic_wood / olympus_marble)
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "activePanelSkin" VARCHAR(64) NOT NULL DEFAULT 'classic_wood';
