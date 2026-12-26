import {
  CalculatedBrute,
  computePantheonBruteStats,
  type PantheonBaseStatsSnapshot,
} from '@labrute/core';

/**
 * Re-applies unified Pantheon stats (God tree + Divine Aura + Title + Equipment)
 * onto a client-side CalculatedBrute whenever its Pantheon/Aura/Title/Gear changes,
 * always computing from the preserved raw `pantheonBaseStats` snapshot so bonuses
 * never stack twice and immediately reflect in the Cell without a page reload.
 */
export const recalculateHookBrute = <T extends CalculatedBrute>(
  prev: T,
  patch: Partial<T>,
): T => {
  const baseSnapshot: PantheonBaseStatsSnapshot = prev.pantheonBaseStats ?? {
    hpValue: prev.hpValue,
    strengthValue: prev.strengthValue,
    agilityValue: prev.agilityValue,
    speedValue: prev.speedValue,
  };

  const merged: T = {
    ...prev,
    ...patch,
    pantheonBaseStats: baseSnapshot,
  };

  const computed = computePantheonBruteStats(baseSnapshot, {
    godProgress: merged.godProgress,
    activeGod: merged.activeGod,
    equippedAura: merged.equippedAura,
    isGodState: merged.isGodState,
    isFallenGod: merged.isFallenGod,
    supremeSkill: merged.supremeSkill,
    equippedTitle: merged.equippedTitle,
    equipmentItems: merged.equipmentItems,
  });

  if (!computed.hasPantheonBonuses) {
    return {
      ...merged,
      hpValue: baseSnapshot.hpValue,
      strengthValue: baseSnapshot.strengthValue,
      agilityValue: baseSnapshot.agilityValue,
      speedValue: baseSnapshot.speedValue,
      pantheonBaseStats: undefined,
    };
  }

  return {
    ...merged,
    hpValue: computed.hpValue,
    strengthValue: computed.strengthValue,
    agilityValue: computed.agilityValue,
    speedValue: computed.speedValue,
    pantheonBaseStats: baseSnapshot,
  };
};
