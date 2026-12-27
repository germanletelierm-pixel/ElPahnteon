import type { SkillName } from '@labrute/prisma';
import {
  type FightStat,
  type SkillModifier,
  SkillModifiers,
  skills,
} from '../brute/skills.js';
import type { ServerHookBrute } from '../types.js';

export const PANTHEON_SKILL_MIN_LEVEL = 1;

export const PANTHEON_SKILL_MAX_LEVEL = 3;

export const PANTHEON_SKILLS_RESET_GOLD_COST = 1000;

export const PANTHEON_SINGLE_SKILL_RESET_GOLD_COST = 350;

export type BruteSkillProgressDTO = {
  skill: SkillName;
  level: number;
};

export type PantheonUpgradeSkillResponse = {
  skill: SkillName;
  level: number;
  maxLevel: number;
  goldCost: number;
  userGold: number;
  brute: ServerHookBrute;
};

export type PantheonResetSkillsRequest = {
  skill?: SkillName;
};

export type PantheonResetSkillsResponse = {
  resetCount: number;
  skill: SkillName | null;
  goldCost: number;
  respecCostGold: number;
  userGold: number;
  brute: ServerHookBrute;
};

export const clampSkillLevel = (level: number | null | undefined): number => {
  if (typeof level !== 'number' || !Number.isFinite(level)) {
    return PANTHEON_SKILL_MIN_LEVEL;
  }

  return Math.max(
    PANTHEON_SKILL_MIN_LEVEL,
    Math.min(PANTHEON_SKILL_MAX_LEVEL, Math.floor(level)),
  );
};

/**
 * Gold cost to upgrade an already-owned skill directly from `currentLevel` to `currentLevel + 1`.
 * Returns 0 when already at Lv 3/3.
 */
export const getSkillUpgradeGoldCost = (
  skillName: SkillName,
  currentLevel: number | null | undefined,
): number => {
  const clamped = clampSkillLevel(currentLevel);

  if (clamped >= PANTHEON_SKILL_MAX_LEVEL) {
    return 0;
  }

  const isBooster = skills[skillName]?.type === 'booster';

  if (clamped === 1) {
    return isBooster ? 650 : 450;
  }

  return isBooster ? 1500 : 1100;
};

export type PantheonExtraSkillBonus = {
  blockPct?: number;
  counterPct?: number;
  reversalPct?: number;
  comboPct?: number;
  evasionPct?: number;
  initiativeFlat?: number;
  armorPct?: number;
  accuracyPct?: number;
  deflectPct?: number;
  disarmPct?: number;
  weaponGripPct?: number;
  healingPct?: number;
  critChanceReductionPct?: number;
  critDamageReductionPct?: number;
  poisonPct?: number;
};

type ExtraSkillScalingEntry = {
  lv2: PantheonExtraSkillBonus;
  lv3: PantheonExtraSkillBonus;
};

/**
 * Pantheon-only Lv 2/3 scaling for skills that originally had flat boolean behavior.
 * Applied strictly under `pantheon?.enabled === true` so legacy golden hashes stay intact.
 */
const PANTHEON_EXTRA_SKILL_SCALING: Partial<Record<SkillName, ExtraSkillScalingEntry>> = {
  shield: {
    lv2: { blockPct: 4 },
    lv3: { blockPct: 8 },
  },
  sixthSense: {
    lv2: { counterPct: 5 },
    lv3: { counterPct: 10 },
  },
  hostility: {
    lv2: { reversalPct: 5 },
    lv3: { reversalPct: 10 },
  },
  fistsOfFury: {
    lv2: { comboPct: 6 },
    lv3: { comboPct: 12 },
  },
  untouchable: {
    lv2: { evasionPct: 4 },
    lv3: { evasionPct: 8 },
  },
  balletShoes: {
    lv2: { evasionPct: 4 },
    lv3: { evasionPct: 8 },
  },
  firstStrike: {
    lv2: { initiativeFlat: 8 },
    lv3: { initiativeFlat: 16 },
  },
  survival: {
    lv2: { armorPct: 3 },
    lv3: { armorPct: 6 },
  },
  bodybuilder: {
    lv2: { accuracyPct: 5 },
    lv3: { accuracyPct: 10 },
  },
  sabotage: {
    lv2: { disarmPct: 4 },
    lv3: { disarmPct: 8 },
  },
  shock: {
    lv2: { disarmPct: 4 },
    lv3: { disarmPct: 8 },
  },
  thief: {
    lv2: { disarmPct: 4 },
    lv3: { disarmPct: 8 },
  },
  stickyHands: {
    lv2: { weaponGripPct: 5 },
    lv3: { weaponGripPct: 10 },
  },
  regeneration: {
    lv2: { healingPct: 5 },
    lv3: { healingPct: 10 },
  },
  treat: {
    lv2: { healingPct: 5 },
    lv3: { healingPct: 10 },
  },
  vampirism: {
    lv2: { healingPct: 5 },
    lv3: { healingPct: 10 },
  },
  fastMetabolism: {
    lv2: { healingPct: 5 },
    lv3: { healingPct: 10 },
  },
  monk: {
    lv2: { deflectPct: 4 },
    lv3: { deflectPct: 8 },
  },
  hideaway: {
    lv2: { accuracyPct: 4 },
    lv3: { accuracyPct: 8 },
  },
  chaining: {
    lv2: { accuracyPct: 4 },
    lv3: { accuracyPct: 8 },
  },
  haste: {
    lv2: { accuracyPct: 4 },
    lv3: { accuracyPct: 8 },
  },
  repulse: {
    lv2: { deflectPct: 4 },
    lv3: { deflectPct: 8 },
  },
  mimic: {
    lv2: { accuracyPct: 4 },
    lv3: { accuracyPct: 8 },
  },
  reload: {
    lv2: { accuracyPct: 4 },
    lv3: { accuracyPct: 8 },
  },
};

export const getStoneSkinCritReduction = (level: number | null | undefined): {
  critChanceReduction: number;
  critDamageReduction: number;
} => {
  const clamped = clampSkillLevel(level);

  if (clamped === 3) {
    return {
      critChanceReduction: 0.25,
      critDamageReduction: 0.4,
    };
  }

  if (clamped === 2) {
    return {
      critChanceReduction: 0.2,
      critDamageReduction: 0.32,
    };
  }

  return {
    critChanceReduction: 0.15,
    critDamageReduction: 0.25,
  };
};

export const getVenomBladePoisonPct = (level: number | null | undefined): number => {
  const clamped = clampSkillLevel(level);

  if (clamped === 3) {
    return 0.06;
  }

  if (clamped === 2) {
    return 0.05;
  }

  return 0.04;
};

export const getPantheonExtraSkillBonus = (
  skillName: SkillName,
  level: number | null | undefined,
): PantheonExtraSkillBonus | null => {
  const clamped = clampSkillLevel(level);

  if (skillName === 'stoneSkin') {
    const stone = getStoneSkinCritReduction(clamped);

    return {
      critChanceReductionPct: Math.round(stone.critChanceReduction * 100),
      critDamageReductionPct: Math.round(stone.critDamageReduction * 100),
    };
  }

  if (skillName === 'venomBlade') {
    return {
      poisonPct: Math.round(getVenomBladePoisonPct(clamped) * 100),
    };
  }

  if (clamped < 2) {
    return null;
  }

  const entry = PANTHEON_EXTRA_SKILL_SCALING[skillName];

  if (!entry) {
    return null;
  }

  return clamped === 3 ? entry.lv3 : entry.lv2;
};

export const getPantheonExtraSkillBonusLine = (
  skillName: SkillName,
  level: number | null | undefined,
  locale: 'es' | 'en',
): string | null => {
  const bonus = getPantheonExtraSkillBonus(skillName, level);

  if (!bonus) {
    return null;
  }

  const parts: string[] = [];

  const push = (val: number | undefined, es: string, en: string) => {
    if (!val) {
      return;
    }

    parts.push(locale === 'es' ? `+${val}% ${es}` : `+${val}% ${en}`);
  };

  push(bonus.blockPct, 'Bloqueo', 'Block');
  push(bonus.counterPct, 'Contraataque', 'Counter');
  push(bonus.reversalPct, 'Reversión', 'Reversal');
  push(bonus.comboPct, 'Combo', 'Combo');
  push(bonus.evasionPct, 'Evasión', 'Evasion');
  push(bonus.armorPct, 'Armadura', 'Armor');
  push(bonus.accuracyPct, 'Precisión', 'Accuracy');
  push(bonus.deflectPct, 'Reflejo', 'Deflect');
  push(bonus.disarmPct, 'Desarme', 'Disarm');
  push(bonus.weaponGripPct, 'Agarre', 'Weapon Grip');
  push(bonus.healingPct, 'Curaciones', 'Healing');

  if (bonus.initiativeFlat) {
    parts.push(locale === 'es'
      ? `+${bonus.initiativeFlat} Iniciativa`
      : `+${bonus.initiativeFlat} Initiative`);
  }

  if (bonus.critChanceReductionPct && bonus.critDamageReductionPct) {
    parts.push(locale === 'es'
      ? `+${bonus.critChanceReductionPct}% Resist. prob. crítico · +${bonus.critDamageReductionPct}% Resist. daño crítico`
      : `+${bonus.critChanceReductionPct}% Crit chance resist · +${bonus.critDamageReductionPct}% Crit damage resist`);
  }

  if (bonus.poisonPct) {
    parts.push(locale === 'es'
      ? `Veneno ${bonus.poisonPct}% PV/turno`
      : `Poison ${bonus.poisonPct}% HP/turn`);
  }

  return parts.length > 0 ? parts.join(' · ') : null;
};

/**
 * Returns skill modifiers with all negative self-penalties stripped for Pantheon mode,
 * while preserving positive bonuses and opponent-targeting reductions (`opponent: true`).
 * Legacy combat (`!pantheon?.enabled`) continues reading raw `SkillModifiers` untouched.
 */
export const getPantheonPositiveSkillModifiers = (
  skillName: SkillName,
): Partial<Record<FightStat, SkillModifier>> => {
  const rawModifiers = SkillModifiers[skillName];
  const filtered: Partial<Record<FightStat, SkillModifier>> = {};

  for (const [unsafeStat, modifier] of Object.entries(rawModifiers)) {
    const stat = unsafeStat as FightStat;

    if (!modifier) {
      continue;
    }

    if (modifier.opponent) {
      filtered[stat] = modifier;
      continue;
    }

    const nextModifier: SkillModifier = {
      ...(modifier.weaponType !== undefined ? { weaponType: modifier.weaponType } : {}),
      ...(modifier.details ? { details: modifier.details } : {}),
    };

    if (modifier.flat && modifier.flat.some((v) => v > 0)) {
      nextModifier.flat = [
        Math.max(0, modifier.flat[0] ?? 0),
        Math.max(0, modifier.flat[1] ?? 0),
        Math.max(0, modifier.flat[2] ?? 0),
      ];
    }

    if (modifier.percent && modifier.percent.some((v) => v > 0)) {
      nextModifier.percent = [
        Math.max(0, modifier.percent[0] ?? 0),
        Math.max(0, modifier.percent[1] ?? 0),
        Math.max(0, modifier.percent[2] ?? 0),
      ];
    }

    if (nextModifier.flat || nextModifier.percent) {
      filtered[stat] = nextModifier;
    }
  }

  return filtered;
};

/**
 * Expected baseline stat modifier (>= 1) counting only positive skill percentage bonuses.
 * Used to neutralize inherited negative modifiers (e.g. Immortality -25%, Armor -15%).
 */
export const getExpectedPositiveBaseStatModifier = (
  skillsMap: Partial<Record<SkillName, number>>,
  stat: 'strength' | 'agility' | 'speed',
): number => {
  let modifier = 1;

  for (const [unsafeSkill, rawTier] of Object.entries(skillsMap)) {
    if (!rawTier || rawTier <= 0) {
      continue;
    }

    const tier = clampSkillLevel(rawTier);
    const positive = getPantheonPositiveSkillModifiers(unsafeSkill as SkillName)[stat];

    if (positive?.percent) {
      modifier += Math.max(0, positive.percent[tier - 1] ?? 0);
    }
  }

  return Number(modifier.toFixed(4));
};
