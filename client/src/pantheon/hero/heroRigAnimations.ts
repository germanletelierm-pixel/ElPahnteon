import type { Animation } from 'labrute-pixi-fighter';

export type HeroRigPose = {
  rootX: number;
  rootY: number;
  rootRot: number;
  torsoRot: number;
  headRot: number;
  frontArmRot: number;
  backArmRot: number;
  frontLegRot: number;
  backLegRot: number;
  weaponRot: number;
  weaponVisible: boolean;
  flashAlpha: number;
};

export type HeroAnimationEventMarker = {
  frame: number;
  event: string;
};

export type HeroAnimationSpec = {
  duration: number;
  loop: boolean;
  events: readonly HeroAnimationEventMarker[];
  sample: (progress: number, timeSec: number) => HeroRigPose;
};

export const NEUTRAL_RIG_POSE: HeroRigPose = {
  rootX: 0,
  rootY: 0,
  rootRot: 0,
  torsoRot: 0,
  headRot: 0,
  frontArmRot: 0,
  backArmRot: 0,
  frontLegRot: 0,
  backLegRot: 0,
  weaponRot: 0,
  weaponVisible: true,
  flashAlpha: 0,
};

const pose = (partial: Partial<HeroRigPose>): HeroRigPose => ({
  ...NEUTRAL_RIG_POSE,
  ...partial,
});

const attackSample = (
  p: number,
  windRot: number,
  strikeRot: number,
  weaponSwing: number,
): HeroRigPose => {
  if (p < 0.32) {
    const t = p / 0.32;

    return pose({
      rootX: -4 * t,
      torsoRot: -0.22 * t,
      headRot: 0.08 * t,
      frontArmRot: windRot * t,
      backArmRot: 0.25 * t,
      frontLegRot: -0.18 * t,
      backLegRot: 0.16 * t,
      weaponRot: -0.35 * t,
    });
  }

  if (p < 0.62) {
    const t = (p - 0.32) / 0.3;

    return pose({
      rootX: -4 + (14 * t),
      torsoRot: -0.22 + (0.48 * t),
      headRot: 0.08 - (0.14 * t),
      frontArmRot: windRot + ((strikeRot - windRot) * t),
      backArmRot: 0.25 - (0.55 * t),
      frontLegRot: -0.18 + (0.44 * t),
      backLegRot: 0.16 - (0.36 * t),
      weaponRot: -0.35 + (weaponSwing * t),
    });
  }

  const t = (p - 0.62) / 0.38;
  const easeOut = 1 - t;

  return pose({
    rootX: 10 * easeOut,
    torsoRot: 0.26 * easeOut,
    headRot: -0.06 * easeOut,
    frontArmRot: strikeRot * easeOut,
    backArmRot: -0.3 * easeOut,
    frontLegRot: 0.26 * easeOut,
    backLegRot: -0.2 * easeOut,
    weaponRot: (weaponSwing - 0.35) * easeOut,
  });
};

const makeAttackSpec = (
  anim: string,
  duration: number,
  windRot: number,
  strikeRot: number,
  weaponSwing: number,
): HeroAnimationSpec => ({
  duration,
  loop: false,
  events: [
    {
      frame: Math.round(duration * 0.5),
      event: `${anim}:hit`,
    },
    {
      frame: duration,
      event: `${anim}:end`,
    },
  ],
  sample: (p) => attackSample(p, windRot, strikeRot, weaponSwing),
});

const hitSample = (p: number, intensity: number): HeroRigPose => {
  const wave = Math.sin(p * Math.PI);

  return pose({
    rootX: -6 * intensity * wave,
    torsoRot: -0.26 * intensity * wave,
    headRot: -0.22 * intensity * wave,
    frontArmRot: 0.42 * wave,
    backArmRot: -0.35 * wave,
    frontLegRot: 0.12 * wave,
    backLegRot: -0.1 * wave,
    flashAlpha: wave > 0.25 ? Math.min(0.65, wave * 0.65) : 0,
  });
};

const makeHitSpec = (anim: string, intensity: number): HeroAnimationSpec => ({
  duration: 10,
  loop: false,
  events: [{
    frame: 10,
    event: `${anim}:end`,
  }],
  sample: (p) => hitSample(p, intensity),
});

export const HERO_ANIMATION_SPECS: Record<Animation, HeroAnimationSpec> = {
  idle: {
    duration: 48,
    loop: true,
    events: [],
    sample: (_p, timeSec) => {
      const breath = Math.sin(timeSec * 3.1);

      return pose({
        rootY: -1.4 * Math.abs(breath),
        torsoRot: 0.03 * breath,
        headRot: -0.02 * breath,
        frontArmRot: 0.055 * breath,
        backArmRot: -0.05 * breath,
      });
    },
  },
  monk: {
    duration: 48,
    loop: true,
    events: [],
    sample: (_p, timeSec) => {
      const hover = Math.sin(timeSec * 2.6);

      return pose({
        rootY: -5 + (2.5 * hover),
        torsoRot: 0.02 * hover,
        headRot: -0.03 * hover,
        frontArmRot: -0.32,
        backArmRot: 0.26,
        frontLegRot: 0.25,
        backLegRot: -0.25,
      });
    },
  },
  run: {
    duration: 16,
    loop: true,
    events: [],
    sample: (p) => {
      const s = Math.sin(p * Math.PI * 2);
      const bob = Math.abs(Math.cos(p * Math.PI * 2));

      return pose({
        rootY: -4.2 * bob,
        torsoRot: 0.14 + (0.04 * s),
        headRot: -0.08,
        frontArmRot: -0.65 * s,
        backArmRot: 0.65 * s,
        frontLegRot: 0.58 * s,
        backLegRot: -0.58 * s,
        weaponRot: -0.25 * s,
      });
    },
  },
  arrive: {
    duration: 16,
    loop: true,
    events: [
      {
        frame: 0,
        event: 'arrive:start',
      },
      {
        frame: 14,
        event: 'arrive:end',
      },
    ],
    sample: (p) => {
      const s = Math.sin(p * Math.PI * 2);

      return pose({
        rootY: -4.5 * Math.abs(Math.cos(p * Math.PI * 2)),
        torsoRot: 0.16,
        headRot: -0.08,
        frontArmRot: -0.6 * s,
        backArmRot: 0.6 * s,
        frontLegRot: 0.56 * s,
        backLegRot: -0.56 * s,
      });
    },
  },
  fist: makeAttackSpec('fist', 13, -1.05, 1.38, 0.4),
  slash: makeAttackSpec('slash', 15, -1.45, 1.25, 1.85),
  estoc: makeAttackSpec('estoc', 14, -0.8, 1.48, 0.55),
  whip: makeAttackSpec('whip', 16, -1.6, 1.32, 2.05),
  attack: makeAttackSpec('attack', 14, -1.2, 1.35, 1.25),
  'prepare-throw': {
    duration: 10,
    loop: false,
    events: [{
      frame: 10,
      event: 'prepare-throw:end',
    }],
    sample: (p) => pose({
      torsoRot: -0.28 * p,
      frontArmRot: -1.75 * p,
      backArmRot: 0.45 * p,
      weaponRot: -0.7 * p,
    }),
  },
  throw: {
    duration: 10,
    loop: false,
    events: [{
      frame: 10,
      event: 'throw:end',
    }],
    sample: (p) => pose({
      torsoRot: -0.28 + (0.52 * p),
      frontArmRot: -1.75 + (2.9 * p),
      backArmRot: 0.45 - (0.7 * p),
      weaponVisible: p < 0.35,
    }),
  },
  launch: {
    duration: 12,
    loop: false,
    events: [{
      frame: 12,
      event: 'launch:end',
    }],
    sample: (p) => pose({
      torsoRot: 0.18 * Math.sin(p * Math.PI),
      frontArmRot: -1.25 * Math.sin(p * Math.PI),
    }),
  },
  block: {
    duration: 12,
    loop: false,
    events: [{
      frame: 12,
      event: 'block:end',
    }],
    sample: (p) => {
      const guard = Math.sin(p * Math.PI);

      return pose({
        rootX: -2 * guard,
        torsoRot: -0.08 * guard,
        frontArmRot: -0.95 * guard,
        backArmRot: -0.78 * guard,
        weaponRot: -0.85 * guard,
      });
    },
  },
  evade: {
    duration: 12,
    loop: false,
    events: [{
      frame: 12,
      event: 'evade:end',
    }],
    sample: (p) => {
      const lean = Math.sin(p * Math.PI);

      return pose({
        rootX: -10 * lean,
        rootY: -4 * lean,
        torsoRot: -0.32 * lean,
        headRot: 0.12 * lean,
        frontLegRot: -0.32 * lean,
        backLegRot: 0.32 * lean,
      });
    },
  },
  hit: makeHitSpec('hit', 1),
  'hit-0': makeHitSpec('hit-0', 0.9),
  'hit-1': makeHitSpec('hit-1', 1.15),
  'hit-2': makeHitSpec('hit-2', 1.35),
  equip: {
    duration: 10,
    loop: false,
    events: [{
      frame: 10,
      event: 'equip:end',
    }],
    sample: (p) => pose({
      frontArmRot: -0.85 * Math.sin(p * Math.PI),
      weaponRot: -0.45 * Math.sin(p * Math.PI),
    }),
  },
  trash: {
    duration: 12,
    loop: false,
    events: [
      {
        frame: 6,
        event: 'trash:trashed',
      },
      {
        frame: 12,
        event: 'trash:end',
      },
    ],
    sample: (p) => pose({
      torsoRot: 0.18 * Math.sin(p * Math.PI),
      frontArmRot: -1.45 * Math.sin(p * Math.PI),
      weaponVisible: p < 0.5,
    }),
  },
  drink: {
    duration: 14,
    loop: false,
    events: [{
      frame: 14,
      event: 'drink:end',
    }],
    sample: (p) => {
      const lift = Math.sin(p * Math.PI);

      return pose({
        headRot: -0.22 * lift,
        frontArmRot: -1.15 * lift,
      });
    },
  },
  eat: {
    duration: 14,
    loop: false,
    events: [{
      frame: 14,
      event: 'eat:end',
    }],
    sample: (p) => pose({
      torsoRot: 0.24 * Math.sin(p * Math.PI),
      frontArmRot: -0.95 * Math.sin(p * Math.PI),
    }),
  },
  steal: {
    duration: 12,
    loop: false,
    events: [{
      frame: 12,
      event: 'steal:end',
    }],
    sample: (p) => pose({
      rootX: 10 * Math.sin(p * Math.PI),
      torsoRot: 0.22 * Math.sin(p * Math.PI),
      frontArmRot: 1.2 * Math.sin(p * Math.PI),
    }),
  },
  stolen: {
    duration: 12,
    loop: false,
    events: [{
      frame: 12,
      event: 'stolen:end',
    }],
    sample: (p) => hitSample(p, 0.85),
  },
  strengthen: {
    duration: 14,
    loop: false,
    events: [{
      frame: 14,
      event: 'strengthen:end',
    }],
    sample: (p) => {
      const flex = Math.sin(p * Math.PI);

      return pose({
        rootY: -4 * flex,
        torsoRot: -0.1 * flex,
        frontArmRot: -1.4 * flex,
        backArmRot: 1.3 * flex,
      });
    },
  },
  trapped: {
    duration: 24,
    loop: true,
    events: [],
    sample: (_p, timeSec) => {
      const wiggle = Math.sin(timeSec * 12) * 0.06;

      return pose({
        torsoRot: wiggle,
        frontArmRot: 0.35 + wiggle,
        backArmRot: -0.35 - wiggle,
      });
    },
  },
  grab: {
    duration: 12,
    loop: true,
    events: [],
    sample: () => pose({
      frontArmRot: -1.1,
      backArmRot: -1.0,
      torsoRot: 0.14,
    }),
  },
  grabbed: {
    duration: 12,
    loop: true,
    events: [],
    sample: () => pose({
      torsoRot: -0.25,
      frontArmRot: 0.45,
      backArmRot: -0.45,
    }),
  },
  win: {
    duration: 24,
    loop: false,
    events: [
      {
        frame: 0,
        event: 'win:start',
      },
      {
        frame: 12,
        event: 'win:hand-raised',
      },
    ],
    sample: (p) => {
      const raise = Math.min(1, p * 2);

      return pose({
        rootY: -3.5 * Math.sin(raise * Math.PI * 0.5),
        torsoRot: -0.08 * raise,
        headRot: -0.08 * raise,
        frontArmRot: -2.45 * raise,
        backArmRot: 0.25 * raise,
        weaponRot: -0.2 * raise,
      });
    },
  },
  train: {
    duration: 14,
    loop: true,
    events: [],
    sample: (p) => attackSample(p, -1.0, 1.15, 0.9),
  },
  train2: {
    duration: 14,
    loop: true,
    events: [],
    sample: (p) => attackSample(p, -1.35, 1.3, 1.5),
  },
  death: {
    duration: 18,
    loop: false,
    events: [{
      frame: 14,
      event: 'death:drop',
    }],
    sample: (p) => {
      const fall = Math.min(1, p / 0.8);
      const eased = fall * fall;

      return pose({
        rootY: 4 * eased,
        rootX: -12 * eased,
        rootRot: -1.48 * eased,
        frontArmRot: 0.55 * eased,
        backArmRot: -0.4 * eased,
        headRot: -0.2 * eased,
      });
    },
  },
};

export const collectCrossedEvents = (
  anim: Animation,
  prevFrame: number,
  nextFrame: number,
  direction: 1 | -1,
): string[] => {
  const spec = HERO_ANIMATION_SPECS[anim] ?? HERO_ANIMATION_SPECS.idle;
  const triggered: string[] = [];

  for (const marker of spec.events) {
    if (direction === 1) {
      if (prevFrame < marker.frame && nextFrame >= marker.frame) {
        triggered.push(marker.event);
      }
    } else if (prevFrame > marker.frame && nextFrame <= marker.frame) {
      triggered.push(marker.event);
    }
  }

  return triggered;
};
