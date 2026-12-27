import type {
  EquipmentSlot, GodName, ItemRarity, WeaponName,
} from '@labrute/prisma';
import { getValidatedEquippedAura, PANTHEON_DIVINE_AURAS } from './auras.js';
import { parseEquipmentBonusStats } from './equipment.js';
import {
  canBruteEquipRarity,
  getWeaponRarityPassiveBonuses,
  type PantheonRarityLockSubject,
} from './forging.js';
import { getPantheonWeaponRarityId } from './weaponRarity.js';
import {
  aggregatePantheonGodBonuses,
  type BruteGodProgressDTO,
  getGodProgressLevelsMap,
  getGodUnlockedNodesMap,
  PANTHEON_MAX_ARMOR_CAP,
  PANTHEON_MAX_EVASION_CAP,
} from './gods.js';
import {
  getPantheonPositiveSkillModifiers,
} from './skillLevels.js';
import { getPantheonTitleById } from './titles.js';

export type PantheonBaseStatsSnapshot = {
  hpValue: number;
  strengthValue: number;
  agilityValue: number;
  speedValue: number;
};

/**
 * Equipment bonuses aggregated from equipped armor/amulet/ring items.
 * Populated in F4-7; kept zero-safe here so F4-1 establishes one unified pipeline.
 */
export type PantheonGearBonusSummary = {
  hpFlat: number;
  strengthFlat: number;
  agilityFlat: number;
  speedFlat: number;
  hpPct: number;
  strengthPct: number;
  agilityPct: number;
  speedPct: number;
  armorPct: number;
  damagePct: number;
  damageResistPct: number;
  critChancePct: number;
  evasionPct: number;
  healingPct: number;
};

export type PantheonEquipmentStatInput = {
  equipped?: boolean;
  slot?: EquipmentSlot;
  templateKey?: string;
  rarity?: ItemRarity;
  forgeLevel?: number;
  bonusStats?: unknown;
  stats?: Partial<PantheonGearBonusSummary> | null;
};

export type PantheonWeaponPassiveInput = {
  weapon: WeaponName;
  rarity?: ItemRarity | null;
};

export type PantheonBruteStatsContext = {
  godProgress?: readonly Pick<BruteGodProgressDTO, 'god' | 'level' | 'unlockedNodeIds'>[] | null;
  activeGod?: GodName | null;
  equippedAura?: GodName | null;
  isGodState?: boolean | null;
  isFallenGod?: boolean | null;
  supremeSkill?: string | null;
  equippedTitle?: string | null;
  equipmentItems?: readonly PantheonEquipmentStatInput[] | null;
  level?: number;
  weaponBeltItems?: readonly PantheonWeaponPassiveInput[] | null;
};

export type PantheonComputedBruteStats = {
  hpValue: number;
  strengthValue: number;
  agilityValue: number;
  speedValue: number;
  hpPct: number;
  strengthPct: number;
  agilityPct: number;
  speedPct: number;
  armorPct: number;
  damageBonusPct: number;
  damageResistPct: number;
  healingBonusPct: number;
  evasionPct: number;
  critChancePct: number;
  hasPantheonBonuses: boolean;
};

const pctMult = (pct: number): number => 1 + (pct / 100);

export const emptyGearBonusSummary = (): PantheonGearBonusSummary => ({
  hpFlat: 0,
  strengthFlat: 0,
  agilityFlat: 0,
  speedFlat: 0,
  hpPct: 0,
  strengthPct: 0,
  agilityPct: 0,
  speedPct: 0,
  armorPct: 0,
  damagePct: 0,
  damageResistPct: 0,
  critChancePct: 0,
  evasionPct: 0,
  healingPct: 0,
});

export const aggregateEquippedGearBonuses = (
  items?: readonly PantheonEquipmentStatInput[] | null,
  bruteLock?: PantheonRarityLockSubject,
): PantheonGearBonusSummary => {
  const total = emptyGearBonusSummary();

  if (!items || items.length === 0) {
    return total;
  }

  for (const item of items) {
    if (!item.equipped) {
      continue;
    }

    if (bruteLock && item.rarity && !canBruteEquipRarity(item.rarity, bruteLock).allowed) {
      continue;
    }

    const resolved = item.stats
      ?? (item.templateKey ? parseEquipmentBonusStats(item.templateKey, item.bonusStats) : null);

    if (!resolved) {
      continue;
    }

    total.hpFlat += resolved.hpFlat ?? 0;
    total.strengthFlat += resolved.strengthFlat ?? 0;
    total.agilityFlat += resolved.agilityFlat ?? 0;
    total.speedFlat += resolved.speedFlat ?? 0;
    total.hpPct += resolved.hpPct ?? 0;
    total.strengthPct += resolved.strengthPct ?? 0;
    total.agilityPct += resolved.agilityPct ?? 0;
    total.speedPct += resolved.speedPct ?? 0;
    total.armorPct += resolved.armorPct ?? 0;
    total.damagePct += resolved.damagePct ?? 0;
    total.damageResistPct += resolved.damageResistPct ?? 0;
    total.critChancePct += resolved.critChancePct ?? 0;
    total.evasionPct += resolved.evasionPct ?? 0;
    total.healingPct += resolved.healingPct ?? 0;
  }

  return total;
};

/**
 * Single source of truth for displaying and validating a brute's real Pantheon stats
 * (unlocked God nodes + Supreme/Shining Armor + validated Divine Aura + Title + Equipment).
 *
 * Legacy brutes with no Pantheon progression return the exact base stats unchanged.
 */
export const computePantheonBruteStats = (
  base: PantheonBaseStatsSnapshot,
  context: PantheonBruteStatsContext,
): PantheonComputedBruteStats => {
  const progressRows = context.godProgress ?? [];
  const godLevels = getGodProgressLevelsMap(progressRows);
  const godUnlockedNodes = getGodUnlockedNodesMap(progressRows);

  const hasGodProgress = progressRows.some((row) => row.level > 0);
  const godStateActive = Boolean(context.isGodState && !context.isFallenGod);
  const auraGod = getValidatedEquippedAura(context.equippedAura, godLevels);
  const titleDef = getPantheonTitleById(context.equippedTitle);

  const lockSubject: PantheonRarityLockSubject | undefined = context.level !== undefined
    ? {
      level: context.level,
      isGodState: context.isGodState,
      isFallenGod: context.isFallenGod,
    }
    : undefined;

  const gear = aggregateEquippedGearBonuses(context.equipmentItems, lockSubject);

  // Add passive stat bonuses from eligible equipped belt weapons.
  if (context.weaponBeltItems && context.weaponBeltItems.length > 0) {
    for (const entry of context.weaponBeltItems) {
      const effectiveRarity = entry.rarity ?? getPantheonWeaponRarityId(entry.weapon);

      if (lockSubject && !canBruteEquipRarity(effectiveRarity, lockSubject).allowed) {
        continue;
      }

      const passives = getWeaponRarityPassiveBonuses(entry.weapon, effectiveRarity);

      gear.hpPct += passives.hpPct ?? 0;
      gear.strengthPct += passives.strengthPct ?? 0;
      gear.agilityPct += passives.agilityPct ?? 0;
      gear.armorPct += passives.armorPct ?? 0;
      gear.healingPct += passives.healingPct ?? 0;
    }
  }

  const hasGear = (
    gear.hpFlat !== 0
    || gear.strengthFlat !== 0
    || gear.agilityFlat !== 0
    || gear.speedFlat !== 0
    || gear.hpPct !== 0
    || gear.strengthPct !== 0
    || gear.agilityPct !== 0
    || gear.speedPct !== 0
    || gear.armorPct !== 0
    || gear.damagePct !== 0
    || gear.damageResistPct !== 0
    || gear.critChancePct !== 0
    || gear.evasionPct !== 0
    || gear.healingPct !== 0
  );

  if (!hasGodProgress && !godStateActive && !auraGod && !titleDef && !hasGear) {
    return {
      hpValue: base.hpValue,
      strengthValue: base.strengthValue,
      agilityValue: base.agilityValue,
      speedValue: base.speedValue,
      hpPct: 0,
      strengthPct: 0,
      agilityPct: 0,
      speedPct: 0,
      armorPct: 0,
      damageBonusPct: 0,
      damageResistPct: 0,
      healingBonusPct: 0,
      evasionPct: 0,
      critChancePct: 0,
      hasPantheonBonuses: false,
    };
  }

  const aggregated = aggregatePantheonGodBonuses(godLevels, {
    isGodState: Boolean(context.isGodState),
    isFallenGod: Boolean(context.isFallenGod),
    supremeSkill: context.supremeSkill,
    godUnlockedNodes,
  });

  const auraBonus = auraGod ? PANTHEON_DIVINE_AURAS[auraGod].bonusesPct : {};
  const titleBonus = titleDef?.bonuses ?? {};

  // Match combat order (divineCombat.ts -> titleCombat.ts) with flat gear added at base.
  const baseHp = base.hpValue + gear.hpFlat;
  const baseStrength = base.strengthValue + gear.strengthFlat;
  const baseAgility = base.agilityValue + gear.agilityFlat;
  const baseSpeed = base.speedValue + gear.speedFlat;

  const divineHpPct = aggregated.bruteBonusesPct.hpPct + (auraBonus.hpPct ?? 0) + gear.hpPct;
  const divineStrPct = aggregated.bruteBonusesPct.strengthPct + gear.strengthPct;

  const divineAgiPct = aggregated.bruteBonusesPct.agilityPct
    + (auraBonus.agilityPct ?? 0)
    + gear.agilityPct;

  const divineSpdPct = aggregated.bruteBonusesPct.speedPct + gear.speedPct;

  let hpValue = Math.max(1, Math.round(baseHp * pctMult(divineHpPct)));
  let strengthValue = Math.max(1, Math.round(baseStrength * pctMult(divineStrPct)));
  let agilityValue = Math.max(1, Math.round(baseAgility * pctMult(divineAgiPct)));
  let speedValue = Math.max(1, Math.round(baseSpeed * pctMult(divineSpdPct)));

  if (titleBonus.hpPct) {
    hpValue = Math.max(1, Math.round(hpValue * pctMult(titleBonus.hpPct)));
  }

  if (titleBonus.strengthPct) {
    strengthValue = Math.max(1, Math.round(strengthValue * pctMult(titleBonus.strengthPct)));
  }

  if (titleBonus.agilityPct) {
    agilityValue = Math.max(1, Math.round(agilityValue * pctMult(titleBonus.agilityPct)));
  }

  if (titleBonus.speedPct) {
    speedValue = Math.max(1, Math.round(speedValue * pctMult(titleBonus.speedPct)));
  }

  const armorPct = Math.min(
    PANTHEON_MAX_ARMOR_CAP * 100,
    aggregated.bruteBonusesPct.armorPct
      + (auraBonus.armorPct ?? 0)
      + (titleBonus.armorPct ?? 0)
      + gear.armorPct,
  );

  const evasionPct = Math.min(
    PANTHEON_MAX_EVASION_CAP * 100,
    aggregated.bruteBonusesPct.evasionPct + (auraBonus.evasionPct ?? 0) + gear.evasionPct,
  );

  const critChancePct = aggregated.bruteBonusesPct.critChancePct
    + (titleBonus.critChancePct ?? 0)
    + gear.critChancePct;

  return {
    hpValue,
    strengthValue,
    agilityValue,
    speedValue,
    hpPct: divineHpPct + (titleBonus.hpPct ?? 0),
    strengthPct: divineStrPct + (titleBonus.strengthPct ?? 0),
    agilityPct: divineAgiPct + (titleBonus.agilityPct ?? 0),
    speedPct: divineSpdPct + (titleBonus.speedPct ?? 0),
    armorPct,
    damageBonusPct: (auraBonus.damagePct ?? 0) + gear.damagePct,
    damageResistPct: (auraBonus.damageResistPct ?? 0) + gear.damageResistPct,
    healingBonusPct: aggregated.bruteBonusesPct.healingPct
      + (auraBonus.healingPct ?? 0)
      + gear.healingPct,
    evasionPct,
    critChancePct,
    hasPantheonBonuses: true,
  };
};

export type PantheonHpBreakdown = {
  baseAndLevel: number;
  skills: number;
  weaponsAndGear: number;
  pantheonAndAura: number;
  godBlessing: number;
  title: number;
  total: number;
};

export type PantheonHpBreakdownInput = {
  level: number;
  hpStat: number;
  hpModifier: number;
  hpValue: number;
  skills: Partial<Record<import('@labrute/prisma').SkillName, number>>;
  pantheonBaseStats?: PantheonBaseStatsSnapshot;
  godProgress?: readonly Pick<BruteGodProgressDTO, 'god' | 'level' | 'unlockedNodeIds'>[] | null;
  activeGod?: GodName | null;
  equippedAura?: GodName | null;
  isGodState?: boolean | null;
  isFallenGod?: boolean | null;
  supremeSkill?: string | null;
  equippedTitle?: string | null;
  equipmentItems?: readonly PantheonEquipmentStatInput[] | null;
  weaponBeltItems?: readonly PantheonWeaponPassiveInput[] | null;
};

const computeBaseHpOnly = (
  level: number,
  hpStat: number,
  hpModifier: number,
  skillsMap: Partial<Record<import('@labrute/prisma').SkillName, number>>,
): number => {
  let skillFlatHp = 0;
  let skillPctHp = 0;

  for (const [unsafeSkill, rawTier] of Object.entries(skillsMap)) {
    if (!rawTier || rawTier <= 0) {
      continue;
    }

    const tierIndex = Math.max(0, Math.min(2, Math.floor(rawTier) - 1));

    const hpMod = getPantheonPositiveSkillModifiers(
      unsafeSkill as import('@labrute/prisma').SkillName,
    ).hp;

    if (hpMod?.flat) {
      skillFlatHp += Math.max(0, hpMod.flat[tierIndex] ?? 0);
    }

    if (hpMod?.percent) {
      skillPctHp += Math.max(0, hpMod.percent[tierIndex] ?? 0);
    }
  }

  const rawStat = Math.max(0, hpStat - skillFlatHp);
  const rawMod = Math.max(0.1, hpModifier - skillPctHp);

  return Math.max(1, Math.floor(50 + (rawStat * rawMod) + (level * 2)));
};

/**
 * Player-friendly positive HP breakdown guaranteed to sum strictly to `input.hpValue`.
 * Contains zero backend formulas or variable names.
 */
export const computeBruteHpBreakdown = (
  input: PantheonHpBreakdownInput,
): PantheonHpBreakdown => {
  const total = Math.max(1, Math.round(input.hpValue));
  const prePantheonHp = Math.max(1, Math.round(input.pantheonBaseStats?.hpValue ?? total));

  const rawBase = computeBaseHpOnly(
    input.level,
    input.hpStat,
    input.hpModifier,
    input.skills,
  );

  const baseAndLevel = Math.min(prePantheonHp, rawBase);
  const skills = Math.max(0, prePantheonHp - baseAndLevel);

  const dummyBase: PantheonBaseStatsSnapshot = {
    hpValue: prePantheonHp,
    strengthValue: 1,
    agilityValue: 1,
    speedValue: 1,
  };

  const withGearOnly = computePantheonBruteStats(dummyBase, {
    level: input.level,
    equipmentItems: input.equipmentItems,
    weaponBeltItems: input.weaponBeltItems,
    isGodState: input.isGodState,
    isFallenGod: input.isFallenGod,
  }).hpValue;

  const withPantheon = computePantheonBruteStats(dummyBase, {
    level: input.level,
    equipmentItems: input.equipmentItems,
    weaponBeltItems: input.weaponBeltItems,
    godProgress: input.godProgress,
    activeGod: input.activeGod,
    equippedAura: input.equippedAura,
    isGodState: false,
    isFallenGod: false,
  }).hpValue;

  const withGodBlessing = computePantheonBruteStats(dummyBase, {
    level: input.level,
    equipmentItems: input.equipmentItems,
    weaponBeltItems: input.weaponBeltItems,
    godProgress: input.godProgress,
    activeGod: input.activeGod,
    equippedAura: input.equippedAura,
    isGodState: input.isGodState,
    isFallenGod: input.isFallenGod,
    supremeSkill: input.supremeSkill,
  }).hpValue;

  const withTitle = computePantheonBruteStats(dummyBase, {
    level: input.level,
    equipmentItems: input.equipmentItems,
    weaponBeltItems: input.weaponBeltItems,
    godProgress: input.godProgress,
    activeGod: input.activeGod,
    equippedAura: input.equippedAura,
    isGodState: input.isGodState,
    isFallenGod: input.isFallenGod,
    supremeSkill: input.supremeSkill,
    equippedTitle: input.equippedTitle,
  }).hpValue;

  const breakdown: PantheonHpBreakdown = {
    baseAndLevel,
    skills,
    weaponsAndGear: Math.max(0, withGearOnly - prePantheonHp),
    pantheonAndAura: Math.max(0, withPantheon - withGearOnly),
    godBlessing: Math.max(0, withGodBlessing - withPantheon),
    title: Math.max(0, withTitle - withGodBlessing),
    total,
  };

  // Reconcile any ±1 rounding drift onto the final active bucket.
  const currentSum = (
    breakdown.baseAndLevel
    + breakdown.skills
    + breakdown.weaponsAndGear
    + breakdown.pantheonAndAura
    + breakdown.godBlessing
    + breakdown.title
  );

  const delta = total - currentSum;

  if (delta !== 0) {
    if (breakdown.title > 0) {
      breakdown.title = Math.max(0, breakdown.title + delta);
    } else if (breakdown.godBlessing > 0) {
      breakdown.godBlessing = Math.max(0, breakdown.godBlessing + delta);
    } else if (breakdown.pantheonAndAura > 0) {
      breakdown.pantheonAndAura = Math.max(0, breakdown.pantheonAndAura + delta);
    } else if (breakdown.weaponsAndGear > 0) {
      breakdown.weaponsAndGear = Math.max(0, breakdown.weaponsAndGear + delta);
    } else if (breakdown.skills > 0) {
      breakdown.skills = Math.max(0, breakdown.skills + delta);
    } else {
      breakdown.baseAndLevel = Math.max(1, breakdown.baseAndLevel + delta);
    }
  }

  return breakdown;
};
