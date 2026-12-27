-- VP-4: Extend EquipmentSlot to 4 slots (armor, helmet, amulet, ring)
ALTER TYPE "EquipmentSlot" ADD VALUE IF NOT EXISTS 'helmet';
