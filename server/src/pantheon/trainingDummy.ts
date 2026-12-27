import {
  AchievementsStore,
  CalculatedBrute,
  fightBackgrounds,
  Fighter,
  FightStep,
  Modifiers,
  PantheonFightOptions,
  PantheonTrainingDummyResponse,
  PantheonTrainingDummySummary,
  SkillByName,
  SkillId,
  StepType,
  WeaponByName,
  WeaponId,
  weightedRandom,
} from '@labrute/core';
import { Gender } from '@labrute/prisma';
import { applySpy } from '../utils/fight/applySpy.js';
import { createFightRewind } from '../utils/fight/fightRewind.js';
import {
  checkDeaths,
  fighterArrives,
  orderFighters,
  playFighterTurn,
  saboteur,
  Stats,
} from '../utils/fight/fightMethods.js';
import type { DetailedFight, DetailedFighter } from '../utils/fight/generateFight.js';
import { getFighters } from '../utils/fight/getFighters.js';
import { serializeFighterDivineMeta } from './divineCombat.js';

export const TRAINING_DUMMY_ID = '00000000-0000-4000-8000-00000000d001';

export type TrainingDummySummary = PantheonTrainingDummySummary;

export type TrainingDummyResult = PantheonTrainingDummyResponse;

// Builds a deterministic, unarmed target brute scaled for testing builds without risk.
export const createTrainingDummyBrute = (referenceLevel: number): CalculatedBrute => {
  const safeLevel = Number.isFinite(referenceLevel)
    ? Math.max(1, Math.floor(referenceLevel))
    : 1;

  const maxHp = Math.max(300, safeLevel * 60);

  return {
    id: TRAINING_DUMMY_ID,
    name: 'TrainingDummy',
    nameLower: 'trainingdummy',
    deletedAt: null,
    createdAt: new Date(0),
    willBeDeletedAt: null,
    deletionReason: null,
    destinyPath: [],
    previousDestinyPath: [],
    level: safeLevel,
    xp: 0,
    hpStat: maxHp,
    hpModifier: 1,
    hpValue: maxHp,
    strengthStat: 1,
    strengthModifier: 1,
    strengthValue: 1,
    agilityStat: 1,
    agilityModifier: 1,
    agilityValue: 1,
    speedStat: 1,
    speedModifier: 1,
    speedValue: 1,
    ranking: 11,
    gender: Gender.male,
    userId: null,
    body: '00000000000',
    colors: '0'.repeat(96),
    weapons: {},
    weaponBelt: [],
    skills: {},
    pets: {},
    ascensions: 0,
    ascendedWeapons: [],
    ascendedSkills: [],
    ascendedPets: [],
    masterId: null,
    pupilsCount: 0,
    clanId: null,
    registeredForTournament: false,
    nextTournamentDate: null,
    currentTournamentDate: null,
    currentTournamentStepWatched: 0,
    globalTournamentWatchedDate: null,
    globalTournamentRoundWatched: null,
    eventTournamentWatchedDate: null,
    eventTournamentRoundWatched: null,
    lastFight: null,
    lastFightAt: null,
    fightsLeft: 0,
    victories: 0,
    losses: 0,
    rankedRating: 1000,
    rankedWins: 0,
    rankedLosses: 0,
    rankedPeakRating: 1000,
    equippedTitle: null,
    unlockedTitles: [],
    opponentsGeneratedAt: null,
    canRankUpSince: null,
    favorite: false,
    wantToJoinClanId: null,
    tournamentWins: 0,
    eventId: null,
    resets: 0,
    clanRoleId: null,
    activeGod: null,
    equippedAura: null,
    supremeSkill: null,
    isGodState: false,
    isFallenGod: false,
    fallenGodRitualWins: 0,
    lastActiveAt: new Date(0),
    heroAppearance: null,
  };
};

// Computes server-authoritative DPS and crit statistics from generated steps.
export const summarizeTrainingFight = (
  steps: FightStep[],
  teamFighterIndexes: Set<number>,
): TrainingDummySummary => {
  let totalDamage = 0;
  let hits = 0;
  let crits = 0;
  let maxHit = 0;
  let turns = 0;

  for (const step of steps) {
    if (step.a === StepType.AttemptHit && teamFighterIndexes.has(step.f)) {
      turns += 1;

      continue;
    }

    if (step.a === StepType.Hit
      || step.a === StepType.FlashFlood
      || step.a === StepType.Hammer) {
      if (!teamFighterIndexes.has(step.f)) {
        continue;
      }

      hits += 1;
      totalDamage += step.d;

      if (step.d > maxHit) {
        maxHit = step.d;
      }

      if (step.c === 1) {
        crits += 1;
      }
    }
  }

  return {
    totalDamage,
    hits,
    crits,
    maxHit,
    turns,
  };
};

const serializeFighter = (fighter: DetailedFighter): Fighter => {
  const serialized: Fighter = {
    id: fighter.id,
    index: fighter.index,
    team: fighter.team,
    name: fighter.name,
    gender: fighter.gender,
    body: fighter.body,
    colors: fighter.colors,
    rank: fighter.rank,
    level: fighter.level,
    pupilsCount: fighter.pupilsCount,
    agility: fighter.agility,
    strength: fighter.strength,
    speed: fighter.speed,
    type: fighter.type,
    master: fighter.master,
    maxHp: fighter.maxHp,
    hp: fighter.hp,
    weapons: Object.values(fighter.weapons).reduce<Partial<Record<WeaponId, number>>>(
      (acc, weapon) => {
        acc[WeaponByName[weapon.name]] = weapon.tier;

        return acc;
      },
      {},
    ),
    skills: Object.values(fighter.skills).reduce<Partial<Record<SkillId, number>>>(
      (acc, skill) => {
        acc[SkillByName[skill.name]] = skill.tier;

        return acc;
      },
      {},
    ),
    shield: fighter.shield,
  };

  if (fighter.size !== 1) {
    serialized.size = fighter.size;
  }

  if (fighter.eventId) {
    serialized.eventId = fighter.eventId;
  }

  const divine = serializeFighterDivineMeta(fighter);

  if (divine) {
    serialized.divine = divine;
  }

  if (fighter.type === 'brute' && fighter.pantheonHero) {
    serialized.pantheonHero = fighter.pantheonHero;
  }

  return serialized;
};

type SimulateTrainingDummyParams = {
  brute: CalculatedBrute;
  modifiers: Modifiers;
  pantheon?: PantheonFightOptions;
};

// Simulates a zero-persistence sparring fight directly against the pure combat engine
// so no DB writes, credits, XP, or global ServerContext initialization occur.
export const simulateTrainingDummyFight = ({
  brute,
  modifiers,
  pantheon,
}: SimulateTrainingDummyParams): TrainingDummyResult => {
  const dummy = createTrainingDummyBrute(brute.level);
  const background = weightedRandom(fightBackgrounds);

  const activePantheon: PantheonFightOptions = {
    ...pantheon,
    enabled: true,
    mode: '1v1',
    trainingDummy: true,
  };

  const fightDataFighters = getFighters({
    team1: {
      brutes: [brute],
      backups: [],
      bosses: [],
    },
    team2: {
      brutes: [dummy],
      backups: [],
      bosses: [],
    },
    modifiers,
    pantheon: activePantheon,
  });

  const fightData: DetailedFight = {
    modifiers,
    fighters: fightDataFighters,
    initialFighters: JSON.parse(JSON.stringify(fightDataFighters)) as DetailedFighter[],
    steps: [],
    initiative: 0,
    winner: null,
    loser: null,
    overtime: false,
    rewind: createFightRewind(fightDataFighters),
    pantheon: activePantheon,
  };

  const achievementsStore: AchievementsStore = {
    [brute.id]: {
      userId: brute.userId,
      eventId: brute.eventId,
      achievements: {},
    },
    [dummy.id]: {
      userId: null,
      eventId: null,
      achievements: {},
    },
  };

  const stats: Stats = {
    [brute.id]: { userId: brute.userId },
    [dummy.id]: { userId: null },
  };

  for (const fighter of fightData.fighters) {
    fighterArrives(fightData, fighter);
  }

  orderFighters(fightData);

  const leftMain = fightData.fighters.find((f) => f.id === brute.id);
  const rightMain = fightData.fighters.find((f) => f.id === dummy.id);

  if (leftMain && rightMain) {
    applySpy(fightData, leftMain, rightMain);
    applySpy(fightData, rightMain, leftMain);
  }

  saboteur(fightData, achievementsStore);

  let turn = 0;

  while (!fightData.loser && turn < 2000) {
    orderFighters(fightData);

    const firstFighter = fightData.fighters[0];

    if (!firstFighter) {
      break;
    }

    fightData.initiative = firstFighter.initiative;

    if (turn > 1000) {
      fightData.overtime = true;
    }

    playFighterTurn(fightData, stats, achievementsStore);
    checkDeaths(fightData, stats);

    turn += 1;
  }

  if (!fightData.loser) {
    throw new Error('Training dummy fight did not finish');
  }

  const loser = fightData.fighters.find((fighter) => fighter.id === fightData.loser);

  if (!loser) {
    throw new Error('Training dummy loser not found');
  }

  const winner = loser.team === 'L' ? rightMain : leftMain;

  if (!winner) {
    throw new Error('Training dummy winner not found');
  }

  fightData.winner = winner.id;
  fightData.steps.push({
    a: StepType.End,
    w: winner.index,
    l: loser.index,
  });

  const serializedFighters = fightData.initialFighters.map(serializeFighter);

  const teamFighterIndexes = new Set(
    serializedFighters
      .filter((fighter) => fighter.team === 'L')
      .map((fighter) => fighter.index),
  );

  return {
    fight: {
      winnerId: winner.id,
      loserId: loser.id,
      winner: winner.name,
      loser: loser.name,
      fighters: JSON.stringify(serializedFighters),
      steps: JSON.stringify(fightData.steps),
      background: background.name,
    },
    summary: summarizeTrainingFight(fightData.steps, teamFighterIndexes),
  };
};
