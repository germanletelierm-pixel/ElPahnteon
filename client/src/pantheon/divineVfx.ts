import { PantheonDivineVfx } from '@labrute/core';
import type { GodName } from '@labrute/prisma';
import {
  AnimatedSprite, Application, Assets, Container, Graphics, Rectangle, Text, Texture, Ticker,
} from 'pixi.js';
import type { AnimationFighter } from '../utils/fight/utils/findFighter';
import { getFightClock } from '../utils/fight/utils/FightClock';
import { tween } from '../utils/fight/utils/tween';
import { getPantheonAuraSprite } from './auraSprites';

const auraFramesCache = new Map<GodName, Promise<Texture[] | null>>();

export const loadAuraSpriteFrames = (god: GodName): Promise<Texture[] | null> => {
  const existing = auraFramesCache.get(god);

  if (existing) {
    return existing;
  }

  const spec = getPantheonAuraSprite(god);

  if (!spec) {
    return Promise.resolve(null);
  }

  const promise = Assets.load<Texture>(spec.src).then((baseTex) => {
    const frames: Texture[] = [];

    for (let i = 0; i < spec.frameCount; i += 1) {
      frames.push(new Texture({
        source: baseTex.source,
        frame: new Rectangle(i * spec.frameWidth, 0, spec.frameWidth, spec.frameHeight),
      }));
    }

    return frames;
  }).catch(() => {
    auraFramesCache.delete(god);

    return null;
  });

  auraFramesCache.set(god, promise);

  return promise;
};

export const setDivineAuraPlaybackTime = (fighter: AnimationFighter, timeSec: number): void => {
  if (fighter.divineAuraSetTime) {
    fighter.divineAuraSetTime(Math.max(0, timeSec));
  }
};

export const ZEUS_BOLT_SEGMENTS = 7;

export type GodAuraMotif =
  | 'lightning'
  | 'flames'
  | 'leaves'
  | 'sunbeams'
  | 'wisps'
  | 'aegis'
  | 'waves';

export type GodAuraStyle = {
  god: GodName;
  primary: number;
  secondary: number;
  runeColor: number;
  motif: GodAuraMotif;
};

let lastPoseidonWaveAtMs = 0;

export const getGodAuraStyle = (god: GodName | undefined): GodAuraStyle => {
  switch (god) {
    case 'ares':
      return {
        god: 'ares',
        primary: 0xe53935,
        secondary: 0xff6d00,
        runeColor: 0xffab91,
        motif: 'flames',
      };
    case 'gaia':
      return {
        god: 'gaia',
        primary: 0x43a047,
        secondary: 0xa5d6a7,
        runeColor: 0xc8e6c9,
        motif: 'leaves',
      };
    case 'apollo':
      return {
        god: 'apollo',
        primary: 0xffd54f,
        secondary: 0xffa726,
        runeColor: 0xfff8e1,
        motif: 'sunbeams',
      };
    case 'hades':
      return {
        god: 'hades',
        primary: 0x8e24aa,
        secondary: 0x2b1033,
        runeColor: 0xe1bee7,
        motif: 'wisps',
      };
    case 'athena':
      return {
        god: 'athena',
        primary: 0x26c6da,
        secondary: 0xffd54f,
        runeColor: 0xffe082,
        motif: 'aegis',
      };
    case 'poseidon':
      return {
        god: 'poseidon',
        primary: 0x00e5ff,
        secondary: 0x0288d1,
        runeColor: 0xb3e5fc,
        motif: 'waves',
      };
    case 'zeus':
    default:
      return {
        god: 'zeus',
        primary: 0x29b6f6,
        secondary: 0xffd54f,
        runeColor: 0xe1f5fe,
        motif: 'lightning',
      };
  }
};

export const generateLightningPoints = (
  startX: number,
  startY: number,
  endX: number,
  endY: number,
  segments = ZEUS_BOLT_SEGMENTS,
  jitter = 18,
): { x: number; y: number }[] => {
  const safeSegments = Math.max(2, Math.floor(segments));
  const points: { x: number; y: number }[] = [];

  for (let i = 0; i <= safeSegments; i++) {
    const t = i / safeSegments;
    const baseX = startX + ((endX - startX) * t);
    const baseY = startY + ((endY - startY) * t);

    if (i === 0 || i === safeSegments) {
      points.push({
        x: baseX,
        y: baseY,
      });
    } else {
      const side = i % 2 === 0 ? -1 : 1;
      const offset = side * (jitter * (0.55 + (((i * 37) % 10) / 20)));

      points.push({
        x: baseX + offset,
        y: baseY,
      });
    }
  }

  return points;
};

export const getDivineVfxPalette = (kind: PantheonDivineVfx): {
  primary: number;
  secondary: number;
  label?: string;
} => {
  switch (kind) {
    case 'zeusLightning':
    case 'zeus_lightning_strike':
    case 'zeus_lightning_counter':
      return {
        primary: 0x29b6f6,
        secondary: 0xffffff,
        label: '⚡',
      };
    case 'poison':
      return {
        primary: 0x9c27b0,
        secondary: 0x76ff03,
      };
    case 'hades_hellfire':
      return {
        primary: 0xab47bc,
        secondary: 0xff7043,
      };
    case 'aresBleed':
    case 'aresFury':
      return {
        primary: 0xe53935,
        secondary: 0xff1744,
      };
    case 'athenaShield':
    case 'athena_aegis_block':
      return {
        primary: 0x26c6da,
        secondary: 0xffd54f,
      };
    case 'apolloSun':
    case 'apolloFlare':
    case 'apollo_solar_beam':
      return {
        primary: 0xffd54f,
        secondary: 0xffa726,
      };
    case 'gaiaRoots':
    case 'gaia_roots':
    case 'gaia_heal':
      return {
        primary: 0x66bb6a,
        secondary: 0x2e7d32,
      };
    case 'hadesSiphon':
    case 'bloodlust':
      return {
        primary: 0xc62828,
        secondary: 0xff8a80,
      };
    case 'poseidonWave':
    case 'poseidon_tidal_wave':
      return {
        primary: 0x00e5ff,
        secondary: 0x0288d1,
      };
    case 'paralysisEnd':
      return {
        primary: 0x81d4fa,
        secondary: 0xffffff,
      };
  }
};

export const destroyDivineFighterVisuals = (fighter: AnimationFighter): void => {
  if (fighter.paralysisIndicator) {
    fighter.paralysisIndicator.removeFromParent();
    fighter.paralysisIndicator.destroy({ children: true });
    fighter.paralysisIndicator = undefined;
  }

  if (fighter.divineAuraContainer) {
    fighter.divineAuraContainer.removeFromParent();
    fighter.divineAuraContainer.destroy({
      children: true,
      texture: false,
      textureSource: false,
    });
    fighter.divineAuraContainer = undefined;
  }

  fighter.divineAuraSetTime = undefined;

  if (fighter.divineAegisContainer) {
    fighter.divineAegisContainer.removeFromParent();
    fighter.divineAegisContainer.destroy({ children: true });
    fighter.divineAegisContainer = undefined;
  }
};

export const syncDivineStatusVisuals = (
  app: Application | undefined,
  fighter: AnimationFighter,
  seeking: boolean,
): void => {
  if (seeking) {
    return;
  }

  const visibleAlive = Boolean(!fighter.dead && fighter.animation.seekPose.visible);

  if (fighter.divineAuraContainer) {
    fighter.divineAuraContainer.visible = visibleAlive;
  }

  if (fighter.divineAegisContainer) {
    fighter.divineAegisContainer.visible = visibleAlive;
  }

  if (fighter.paralyzed && visibleAlive && app?.stage && !app.stage.destroyed) {
    if (!fighter.paralysisIndicator) {
      const container = new Container();
      const ring = new Graphics();

      ring.ellipse(0, -fighter.animation.baseHeight * 0.45, 22, 34)
        .stroke({
          color: 0x29b6f6,
          width: 2.5,
          alpha: 0.9,
        });
      ring.ellipse(0, -fighter.animation.baseHeight * 0.45, 18, 30)
        .stroke({
          color: 0xffffff,
          width: 1,
          alpha: 0.75,
        });

      const badge = new Text({
        text: '⚡',
        style: {
          fontFamily: 'Arial',
          fontSize: 16,
          fill: 0xfff59d,
          stroke: {
            color: 0x01579b,
            width: 3,
          },
        },
      });

      badge.anchor.set(0.5, 1);
      badge.y = -fighter.animation.baseHeight - 10;

      container.addChild(ring);
      container.addChild(badge);
      container.eventMode = 'none';
      container.zIndex = 999;

      fighter.animation.container.addChild(container);
      fighter.paralysisIndicator = container;
    }

    fighter.paralysisIndicator.visible = true;
  } else if (fighter.paralysisIndicator) {
    fighter.paralysisIndicator.removeFromParent();
    fighter.paralysisIndicator.destroy({ children: true });
    fighter.paralysisIndicator = undefined;
  }
};

const drawHexagon = (
  graphic: Graphics,
  cx: number,
  cy: number,
  radius: number,
  rotation: number,
): void => {
  const pts: number[] = [];

  for (let i = 0; i < 6; i += 1) {
    const angle = rotation + ((i / 6) * Math.PI * 2);

    pts.push(cx + (Math.cos(angle) * radius), cy + (Math.sin(angle) * radius));
  }

  graphic.poly(pts);
};

const drawGroundRuneRing = (
  graphic: Graphics,
  style: GodAuraStyle,
  elapsed: number,
  shining: boolean,
): void => {
  const pulse = 0.92 + (0.08 * Math.sin(elapsed * 3.4));
  const rxOuter = (shining ? 38 : 32) * pulse;
  const ryOuter = (shining ? 13 : 10) * pulse;
  const rxInner = rxOuter * 0.72;
  const ryInner = ryOuter * 0.72;

  graphic.clear();

  graphic.ellipse(0, -2, rxOuter, ryOuter).fill({
    color: style.primary,
    alpha: shining ? 0.2 : 0.13,
  });

  graphic.ellipse(0, -2, rxOuter, ryOuter).stroke({
    color: style.primary,
    width: shining ? 2.6 : 2,
    alpha: shining ? 0.92 : 0.72,
  });
  graphic.ellipse(0, -2, rxInner, ryInner).stroke({
    color: style.secondary,
    width: 1.6,
    alpha: shining ? 0.88 : 0.62,
  });

  // Hades projects a crisp 5-pointed death pentagram inside the ground ellipse.
  if (style.motif === 'wisps') {
    const starOrder = [0, 2, 4, 1, 3, 0];
    const starPts: number[] = [];

    for (const idx of starOrder) {
      const ang = (-Math.PI / 2) + ((idx / 5) * Math.PI * 2);

      starPts.push(
        Math.cos(ang) * rxOuter * 0.85,
        -2 + (Math.sin(ang) * ryOuter * 0.85),
      );
    }

    graphic.poly(starPts).stroke({
      color: 0xe1bee7,
      width: 1.8,
      alpha: 0.92,
    });
  }

  // Apollo adds a solar cross sigil on the arena floor.
  if (style.motif === 'sunbeams') {
    for (let i = 0; i < 8; i += 1) {
      const ang = (elapsed * 0.6) + ((i / 8) * Math.PI * 2);

      graphic.moveTo(Math.cos(ang) * rxInner * 0.6, -2 + (Math.sin(ang) * ryInner * 0.6))
        .lineTo(Math.cos(ang) * rxOuter * 1.05, -2 + (Math.sin(ang) * ryOuter * 1.05))
        .stroke({
          color: style.runeColor,
          width: 1.5,
          alpha: 0.8,
        });
    }
  }

  // Gaia wraps subtle root tendrils along the base ring.
  if (style.motif === 'leaves') {
    graphic.arc(0, -2, rxOuter * 0.88, Math.PI * 0.1, Math.PI * 0.9).stroke({
      color: 0x5d4037,
      width: 2.4,
      alpha: 0.72,
    });
  }

  const tickCount = 6;

  for (let i = 0; i < tickCount; i += 1) {
    const angle = (elapsed * 1.15) + ((i / tickCount) * Math.PI * 2);
    const tx = Math.cos(angle) * rxOuter;
    const ty = -2 + (Math.sin(angle) * ryOuter);

    graphic.circle(tx, ty, shining ? 2.5 : 1.9).fill({
      color: style.runeColor,
      alpha: 0.92,
    });
  }
};

const drawAuraParticles = (
  graphic: Graphics,
  style: GodAuraStyle,
  elapsed: number,
  baseHeight: number,
  shining: boolean,
): void => {
  const count = shining ? 10 : 8;
  const maxRise = Math.max(54, baseHeight * 1.04);

  graphic.clear();

  // Persistent god-specific backdrop shape behind original Brute sprite (clean Apollo solar halo).
  if (style.motif === 'sunbeams') {
    const cx = 0;
    const cy = -baseHeight * 0.62;
    const outerR = shining ? 34 : 29;

    graphic.circle(cx, cy, outerR).stroke({
      color: 0xfff8e1,
      width: 2.6,
      alpha: 0.58 + (0.14 * Math.sin(elapsed * 3.1)),
    });

    for (let r = 0; r < 12; r += 1) {
      const rayAngle = (elapsed * 0.6) + ((r * Math.PI) / 6);
      const len = r % 2 === 0 ? outerR + 10 : outerR + 4;

      const innerR = outerR - 6;

      graphic.moveTo(cx + (Math.cos(rayAngle) * innerR), cy + (Math.sin(rayAngle) * innerR))
        .lineTo(cx + (Math.cos(rayAngle) * len), cy + (Math.sin(rayAngle) * len))
        .stroke({
          color: r % 2 === 0 ? 0xffd54f : 0xfff8e1,
          width: r % 2 === 0 ? 2.2 : 1.3,
          alpha: 0.6,
        });
    }
  } else if (style.motif === 'aegis') {
    drawHexagon(graphic, 0, -baseHeight * 0.5, shining ? 38 : 32, elapsed * 0.9);
    graphic.stroke({
      color: style.primary,
      width: 2.6,
      alpha: 0.72,
    });
    drawHexagon(graphic, 0, -baseHeight * 0.5, shining ? 29 : 24, -elapsed * 1.15);
    graphic.stroke({
      color: style.secondary,
      width: 1.8,
      alpha: 0.65,
    });
  } else if (style.motif === 'leaves') {
    graphic.moveTo(-26, -2)
      .quadraticCurveTo(-14, -12, -2, -2)
      .moveTo(26, -2)
      .quadraticCurveTo(14, -12, 2, -2)
      .stroke({
        color: 0x8d6e63,
        width: 2.6,
        alpha: 0.72,
      });
  }

  for (let i = 0; i < count; i += 1) {
    const seed = (i * 0.6180339) % 1;
    const cycle = ((elapsed * (0.48 + ((i % 3) * 0.14))) + seed) % 1;
    const alpha = Math.sin(cycle * Math.PI) * (shining ? 0.9 : 0.72);
    const angle = (seed * Math.PI * 2) + (elapsed * (style.motif === 'waves' ? 2.1 : 0.85));
    const radiusX = 17 + ((i % 3) * 7.5);
    const x = Math.cos(angle) * radiusX;
    const y = -4 - (cycle * maxRise);
    const color = i % 2 === 0 ? style.primary : style.secondary;

    switch (style.motif) {
      case 'lightning': {
        const zig = i % 2 === 0 ? 6 : -6;

        graphic.moveTo(x, y + 10)
          .lineTo(x + zig, y + 2)
          .lineTo(x - (zig * 0.4), y - 7)
          .stroke({
            color: i % 2 === 0 ? 0x29b6f6 : 0xffffff,
            width: 2,
            alpha,
          });
        break;
      }

      case 'flames': {
        graphic.poly([
          x, y - 10,
          x + 5, y + 2,
          x, y + 6,
          x - 5, y + 2,
        ]).fill({
          color,
          alpha,
        });
        break;
      }

      case 'leaves': {
        graphic.ellipse(x, y, 5, 2.5).fill({
          color,
          alpha,
        });
        graphic.moveTo(x - 4, y + 2)
          .lineTo(x + 4, y - 2)
          .stroke({
            color: 0xc8e6c9,
            width: 1,
            alpha,
          });
        break;
      }

      case 'sunbeams': {
        graphic.moveTo(x * 0.72, 0)
          .lineTo(x, y - 8)
          .stroke({
            color,
            width: shining ? 2.4 : 1.7,
            alpha: alpha * 0.58,
          });
        graphic.circle(x, y, 2.5).fill({
          color: style.runeColor,
          alpha,
        });
        break;
      }

      case 'wisps': {
        graphic.poly([
          x, y - 11,
          x + 4.5, y,
          x, y + 5,
          x - 4.5, y,
        ]).fill({
          color: i % 2 === 0 ? 0x8e24aa : 0x1a0b24,
          alpha: alpha * 0.85,
        });
        graphic.circle(x, y - 5, 2.2).fill({
          color: style.runeColor,
          alpha,
        });
        break;
      }

      case 'aegis': {
        drawHexagon(graphic, x, y, 4.5, elapsed * 1.5);
        graphic.stroke({
          color,
          width: 1.6,
          alpha,
        });
        break;
      }

      case 'waves': {
        graphic.arc(x, y, 6, Math.PI * 0.1, Math.PI * 1.15).stroke({
          color: style.primary,
          width: 2.2,
          alpha,
        });
        graphic.circle(x + 3, y - 3, 2).fill({
          color: 0xffffff,
          alpha,
        });
        break;
      }
    }
  }
};

export const attachShiningDivineAura = (
  app: Application,
  fighter: AnimationFighter,
  speed: React.RefObject<number>,
): void => {
  const auraGod = fighter.divine?.equippedAura ?? fighter.divine?.activeGod;
  const hasDivine = Boolean(fighter.divine?.equippedAura || fighter.divine?.shiningArmor);

  if (!hasDivine || !app.stage || app.stage.destroyed) {
    return;
  }

  if (fighter.divineAuraContainer) {
    return;
  }

  const style = getGodAuraStyle(auraGod);
  const shining = Boolean(fighter.divine?.shiningArmor);
  const spriteSpec = getPantheonAuraSprite(auraGod);
  const aura = new Container();
  const groundRing = new Graphics();
  const particlesLayer = new Graphics();

  drawGroundRuneRing(groundRing, style, 0, shining);
  drawAuraParticles(particlesLayer, style, 0, fighter.animation.baseHeight, shining);

  aura.addChild(groundRing);
  aura.addChild(particlesLayer);
  aura.eventMode = 'none';
  aura.zIndex = -2;

  let elapsed = 0;
  let animSprite: AnimatedSprite | null = null;
  let spriteFrameCount = 1;

  const syncSpriteFrameAndScale = () => {
    if (!animSprite || !spriteSpec) {
      return;
    }

    const frameIdx = Math.floor(elapsed * spriteSpec.fps) % spriteFrameCount;

    animSprite.gotoAndStop(frameIdx);

    const scaleBoost = shining ? 1.06 : 1;

    const targetHeight = Math.max(
      150,
      fighter.animation.baseHeight * spriteSpec.fightScale * scaleBoost,
    );

    const scaleMag = targetHeight / spriteSpec.frameHeight;
    const signX = fighter.animation.container.scale.x < 0 ? -1 : 1;

    animSprite.x = (spriteSpec.centerOffsetX / 100) * spriteSpec.frameWidth * scaleMag * signX;
    // Matches labrute-pixi-fighter brute shadowSprite center (-0.02 * baseHeight)
    animSprite.y = -0.02 * fighter.animation.baseHeight;
    animSprite.scale.set(scaleMag * signX, scaleMag);
  };

  if (spriteSpec) {
    void loadAuraSpriteFrames(spriteSpec.god).then((frames) => {
      if (
        !frames
        || frames.length === 0
        || aura.destroyed
        || fighter.animation.container.destroyed
      ) {
        return;
      }

      const sprite = new AnimatedSprite(frames);

      sprite.autoUpdate = false;
      sprite.loop = true;
      sprite.anchor.set(0.5, spriteSpec.footAnchorRatio);
      sprite.y = 0;
      sprite.eventMode = 'none';

      animSprite = sprite;
      spriteFrameCount = frames.length;
      aura.addChild(sprite);

      // Hide procedural fallback once the official WebP spritesheet is ready.
      groundRing.visible = false;
      particlesLayer.visible = false;
      syncSpriteFrameAndScale();
    });
  }

  const update = (ticker: Ticker) => {
    if (aura.destroyed || fighter.animation.container.destroyed) {
      app.ticker?.remove(update);

      return;
    }

    const currentSpeed = speed.current ?? 1;

    if (currentSpeed <= 0 || fighter.dead) {
      aura.visible = !fighter.dead && fighter.animation.seekPose.visible;

      return;
    }

    aura.visible = fighter.animation.seekPose.visible;
    elapsed += (Math.max(0, ticker.elapsedMS) / 1000) * currentSpeed;

    if (animSprite) {
      syncSpriteFrameAndScale();
    } else {
      drawGroundRuneRing(groundRing, style, elapsed, shining);
      drawAuraParticles(particlesLayer, style, elapsed, fighter.animation.baseHeight, shining);
    }
  };

  fighter.divineAuraSetTime = (timeSec: number) => {
    elapsed = Math.max(0, timeSec);

    if (animSprite) {
      syncSpriteFrameAndScale();
    } else {
      drawGroundRuneRing(groundRing, style, elapsed, shining);
      drawAuraParticles(particlesLayer, style, elapsed, fighter.animation.baseHeight, shining);
    }
  };

  aura.once('destroyed', () => {
    app.ticker?.remove(update);
  });

  fighter.animation.container.addChildAt(aura, 0);
  fighter.divineAuraContainer = aura;
  app.ticker.add(update);
};

/**
 * Attaches Athena's distinct translucent gold-turquoise geometric Aegis shield
 * as a pure overlay layer without altering any original Brute sprite parts.
 */
export const attachAthenaAegisVisual = (
  app: Application,
  fighter: AnimationFighter,
  speed: React.RefObject<number>,
): void => {
  if (!app.stage || app.stage.destroyed || fighter.divineAegisContainer) {
    return;
  }

  const container = new Container();
  const shield = new Graphics();
  const dir = fighter.team === 'L' ? 1 : -1;
  const cx = dir * 18;
  const cy = -fighter.animation.baseHeight * 0.48;

  shield.poly([
    cx, cy - 16,
    cx + (dir * 10), cy - 8,
    cx + (dir * 10), cy + 8,
    cx, cy + 16,
    cx - (dir * 8), cy + 8,
    cx - (dir * 8), cy - 8,
  ]).fill({
    color: 0x26c6da,
    alpha: 0.28,
  }).stroke({
    color: 0xffd54f,
    width: 2.2,
    alpha: 0.9,
  });

  shield.circle(cx + (dir * 1), cy, 4).fill({
    color: 0xffe082,
    alpha: 0.85,
  });

  container.addChild(shield);
  container.eventMode = 'none';
  container.zIndex = 20;

  let elapsed = 0;

  const update = (ticker: Ticker) => {
    if (container.destroyed || fighter.animation.container.destroyed) {
      app.ticker?.remove(update);

      return;
    }

    const currentSpeed = speed.current ?? 1;

    if (currentSpeed <= 0 || fighter.dead) {
      container.visible = !fighter.dead && fighter.animation.seekPose.visible;

      return;
    }

    container.visible = fighter.animation.seekPose.visible;
    elapsed += (Math.max(0, ticker.elapsedMS) / 1000) * currentSpeed;
    container.y = Math.sin(elapsed * 2.8) * 2.2;
    container.alpha = 0.78 + (0.2 * Math.sin(elapsed * 3.6));
  };

  container.once('destroyed', () => {
    app.ticker?.remove(update);
  });

  fighter.animation.container.addChild(container);
  fighter.divineAegisContainer = container;
  app.ticker.add(update);
};

export const playZeusLightningVfx = (
  app: Application,
  target: AnimationFighter,
  speed: React.RefObject<number>,
  attacker?: AnimationFighter,
  isCounter = false,
): void => {
  if (!app.stage || app.stage.destroyed) {
    return;
  }

  const clock = getFightClock();
  const container = new Container();

  container.zIndex = 1050;
  container.eventMode = 'none';

  const targetX = target.animation.container.x;
  const targetY = target.animation.container.y - (target.animation.baseHeight * 0.5);

  const startX = isCounter && attacker ? attacker.animation.container.x : targetX;

  const startY = isCounter && attacker
    ? attacker.animation.container.y - (attacker.animation.baseHeight * 0.5)
    : 0;

  const points = generateLightningPoints(startX, startY, targetX, targetY, ZEUS_BOLT_SEGMENTS, 20);

  const glowBolt = new Graphics();
  const coreBolt = new Graphics();

  points.forEach((pt, idx) => {
    if (idx === 0) {
      glowBolt.moveTo(pt.x, pt.y);
      coreBolt.moveTo(pt.x, pt.y);
    } else {
      glowBolt.lineTo(pt.x, pt.y);
      coreBolt.lineTo(pt.x, pt.y);
    }
  });

  glowBolt.stroke({
    color: isCounter ? 0x00e5ff : 0x29b6f6,
    width: isCounter ? 6 : 7.5,
    alpha: 0.85,
  });
  coreBolt.stroke({
    color: 0xffffff,
    width: 2.5,
    alpha: 1,
  });

  container.addChild(glowBolt);
  container.addChild(coreBolt);

  const sparks = new Graphics();

  for (let i = 0; i < 8; i++) {
    const angle = (i / 8) * Math.PI * 2;
    const dist = 14 + ((i % 2) * 10);

    sparks.moveTo(targetX, targetY);
    sparks.lineTo(targetX + (Math.cos(angle) * dist), targetY + (Math.sin(angle) * dist));
  }

  sparks.stroke({
    color: 0x81d4fa,
    width: 2,
    alpha: 0.95,
  });
  container.addChild(sparks);

  app.stage.addChild(clock.transient(container));

  void tween(container, {
    duration: 0.34 / Math.max(0.5, speed.current || 1),
    ease: 'power2.out',
    alpha: 0,
  }).then(() => {
    container.removeFromParent();
    container.destroy({ children: true });
  }).catch(() => undefined);
};

const playPoseidonTsunamiVfx = (
  app: Application,
  target: AnimationFighter,
  speed: React.RefObject<number>,
  attacker?: AnimationFighter,
): void => {
  if (!app.stage || app.stage.destroyed) {
    return;
  }

  const clock = getFightClock();
  const now = Date.now();
  const fromLeft = attacker ? attacker.team === 'L' : target.team === 'R';

  // Trigger ONE sweeping full-arena wave for simultaneous multi-target Tsunami hits.
  if (now - lastPoseidonWaveAtMs > 90) {
    lastPoseidonWaveAtMs = now;
    const wave = new Container();

    wave.zIndex = 1045;
    wave.eventMode = 'none';

    const g = new Graphics();
    const h = app.screen.height * 0.72;
    const baseY = app.screen.height * 0.9;

    g.poly([
      -42, baseY,
      -42, baseY - h,
      10, baseY - (h * 0.85),
      26, baseY - (h * 0.45),
      18, baseY,
    ]).fill({
      color: 0x0288d1,
      alpha: 0.55,
    });
    g.poly([
      -12, baseY - h,
      14, baseY - (h * 0.86),
      30, baseY - (h * 0.42),
      14, baseY,
    ]).stroke({
      color: 0xb3e5fc,
      width: 6,
      alpha: 0.9,
    });

    wave.addChild(g);
    wave.x = fromLeft ? -30 : app.screen.width + 30;
    wave.scale.x = fromLeft ? 1 : -1;
    app.stage.addChild(clock.transient(wave));

    void tween(wave, {
      duration: 0.48 / Math.max(0.5, speed.current || 1),
      ease: 'power2.inOut',
      x: fromLeft ? app.screen.width + 45 : -45,
      alpha: 0,
    }).then(() => {
      wave.removeFromParent();
      wave.destroy({ children: true });
    }).catch(() => undefined);
  }

  // Impact water splash on each hit enemy.
  const splash = new Container();

  splash.x = target.animation.container.x;
  splash.y = target.animation.container.y - (target.animation.baseHeight * 0.45);
  splash.zIndex = 1046;
  splash.eventMode = 'none';

  const sg = new Graphics();

  sg.arc(0, 0, 24, -Math.PI * 0.75, Math.PI * 0.75).stroke({
    color: 0x00e5ff,
    width: 3.5,
    alpha: 0.92,
  });
  splash.addChild(sg);
  app.stage.addChild(clock.transient(splash));

  void tween(splash, {
    duration: 0.34 / Math.max(0.5, speed.current || 1),
    ease: 'power2.out',
    alpha: 0,
  }).then(() => {
    splash.removeFromParent();
    splash.destroy({ children: true });
  }).catch(() => undefined);
};

const playApolloSolarBeamVfx = (
  app: Application,
  target: AnimationFighter,
  speed: React.RefObject<number>,
): void => {
  if (!app.stage || app.stage.destroyed) {
    return;
  }

  const clock = getFightClock();
  const container = new Container();

  container.zIndex = 1048;
  container.eventMode = 'none';

  const tx = target.animation.container.x;
  const ty = target.animation.container.y;
  const g = new Graphics();

  // Golden pillar descending from sky onto enemy.
  g.rect(tx - 20, 0, 40, ty).fill({
    color: 0xffd54f,
    alpha: 0.38,
  });
  g.rect(tx - 8, 0, 16, ty).fill({
    color: 0xfffde7,
    alpha: 0.88,
  });
  g.ellipse(tx, ty - 4, 28, 10).stroke({
    color: 0xffb300,
    width: 3,
    alpha: 0.95,
  });

  container.addChild(g);
  app.stage.addChild(clock.transient(container));

  void tween(container, {
    duration: 0.4 / Math.max(0.5, speed.current || 1),
    ease: 'power2.out',
    alpha: 0,
  }).then(() => {
    container.removeFromParent();
    container.destroy({ children: true });
  }).catch(() => undefined);
};

const playHadesHellfireVfx = (
  app: Application,
  target: AnimationFighter,
  speed: React.RefObject<number>,
): void => {
  if (!app.stage || app.stage.destroyed) {
    return;
  }

  const clock = getFightClock();
  const container = new Container();

  container.x = target.animation.container.x;
  container.y = target.animation.container.y;
  container.zIndex = 1048;
  container.eventMode = 'none';

  const g = new Graphics();

  // Dark underworld fissure + purple/orange erupting flames.
  g.ellipse(0, -2, 26, 9).fill({
    color: 0x160521,
    alpha: 0.9,
  }).stroke({
    color: 0xab47bc,
    width: 2,
    alpha: 0.9,
  });

  const offsets = [-14, 0, 14];

  offsets.forEach((ox, idx) => {
    const fh = idx === 1 ? 58 : 42;

    g.poly([
      ox, -fh,
      ox + 8, -10,
      ox, 0,
      ox - 8, -10,
    ]).fill({
      color: idx === 1 ? 0xff7043 : 0xab47bc,
      alpha: 0.85,
    });
  });

  container.addChild(g);
  app.stage.addChild(clock.transient(container));

  void tween(container, {
    duration: 0.42 / Math.max(0.5, speed.current || 1),
    ease: 'power2.out',
    y: container.y - 18,
    alpha: 0,
  }).then(() => {
    container.removeFromParent();
    container.destroy({ children: true });
  }).catch(() => undefined);
};

const playGaiaRootsVfx = (
  app: Application,
  target: AnimationFighter,
  speed: React.RefObject<number>,
): void => {
  if (!app.stage || app.stage.destroyed) {
    return;
  }

  const clock = getFightClock();
  const container = new Container();

  container.x = target.animation.container.x;
  container.y = target.animation.container.y;
  container.zIndex = 1047;
  container.eventMode = 'none';

  const g = new Graphics();

  // Thorny brown/green roots erupting from the arena floor around target feet.
  for (let i = -2; i <= 2; i += 1) {
    const bx = i * 9;
    const tipY = -28 - (Math.abs(i) === 1 ? 14 : 4);

    g.moveTo(bx, 0)
      .lineTo(bx + (i * -3), tipY * 0.5)
      .lineTo(bx + (i * -5), tipY)
      .stroke({
        color: i % 2 === 0 ? 0x5d4037 : 0x43a047,
        width: 4,
        alpha: 0.94,
      });
  }

  g.ellipse(0, -10, 22, 7).stroke({
    color: 0x66bb6a,
    width: 2.5,
    alpha: 0.9,
  });

  container.addChild(g);
  app.stage.addChild(clock.transient(container));

  void tween(container, {
    duration: 0.45 / Math.max(0.5, speed.current || 1),
    ease: 'power2.out',
    alpha: 0,
  }).then(() => {
    container.removeFromParent();
    container.destroy({ children: true });
  }).catch(() => undefined);
};

const playAthenaAegisFlashVfx = (
  app: Application,
  target: AnimationFighter,
  speed: React.RefObject<number>,
): void => {
  if (!app.stage || app.stage.destroyed) {
    return;
  }

  const clock = getFightClock();
  const container = new Container();

  container.x = target.animation.container.x;
  container.y = target.animation.container.y - (target.animation.baseHeight * 0.5);
  container.zIndex = 1049;
  container.eventMode = 'none';

  const g = new Graphics();

  drawHexagon(g, 0, 0, 32, 0);
  g.fill({
    color: 0x26c6da,
    alpha: 0.32,
  }).stroke({
    color: 0xffd54f,
    width: 3,
    alpha: 0.98,
  });

  container.addChild(g);
  app.stage.addChild(clock.transient(container));

  void tween(container, {
    duration: 0.36 / Math.max(0.5, speed.current || 1),
    ease: 'power2.out',
    alpha: 0,
  }).then(() => {
    container.removeFromParent();
    container.destroy({ children: true });
  }).catch(() => undefined);
};

export const playDivineStatusVfx = (
  app: Application,
  target: AnimationFighter,
  kind: PantheonDivineVfx,
  speed: React.RefObject<number>,
  attacker?: AnimationFighter,
): void => {
  if (!app.stage || app.stage.destroyed) {
    return;
  }

  if (kind === 'zeusLightning' || kind === 'zeus_lightning_strike') {
    playZeusLightningVfx(app, target, speed, attacker, false);

    return;
  }

  if (kind === 'zeus_lightning_counter') {
    playZeusLightningVfx(app, target, speed, attacker, true);

    return;
  }

  if (kind === 'poseidonWave' || kind === 'poseidon_tidal_wave') {
    playPoseidonTsunamiVfx(app, target, speed, attacker);

    return;
  }

  if (kind === 'apollo_solar_beam') {
    playApolloSolarBeamVfx(app, target, speed);

    return;
  }

  if (kind === 'hades_hellfire') {
    playHadesHellfireVfx(app, target, speed);

    return;
  }

  if (kind === 'gaia_roots') {
    playGaiaRootsVfx(app, target, speed);

    return;
  }

  if (kind === 'athenaShield' || kind === 'athena_aegis_block') {
    playAthenaAegisFlashVfx(app, target, speed);

    return;
  }

  const palette = getDivineVfxPalette(kind);
  const clock = getFightClock();
  const container = new Container();

  container.x = target.animation.container.x;
  container.y = target.animation.container.y - (target.animation.baseHeight * 0.5);
  container.zIndex = 1040;
  container.eventMode = 'none';

  const graphic = new Graphics();

  if (kind === 'aresBleed' || kind === 'aresFury') {
    graphic.moveTo(-18, -16).lineTo(18, 16)
      .stroke({
        color: palette.secondary,
        width: 3,
        alpha: 0.95,
      });
    graphic.moveTo(16, -18).lineTo(-14, 14)
      .stroke({
        color: palette.primary,
        width: 2.5,
        alpha: 0.9,
      });
  } else if (kind === 'poison') {
    for (let i = 0; i < 4; i++) {
      const offsetX = -14 + (i * 9);
      const offsetY = -12 + ((i % 2) * 14);

      graphic.circle(offsetX, offsetY, i % 2 === 0 ? 4 : 3)
        .fill({
          color: i % 2 === 0 ? palette.primary : palette.secondary,
          alpha: 0.88,
        });
    }
  } else {
    graphic.circle(0, 0, 22).stroke({
      color: palette.primary,
      width: 3,
      alpha: 0.85,
    });
    graphic.circle(0, 0, 12).fill({
      color: palette.secondary,
      alpha: 0.3,
    });
  }

  container.addChild(graphic);
  app.stage.addChild(clock.transient(container));

  const floatUp = kind === 'poison'
    || kind === 'apolloSun'
    || kind === 'gaiaRoots'
    || kind === 'gaia_heal'
    || kind === 'hadesSiphon'
    || kind === 'bloodlust';

  void tween(container, {
    duration: 0.42 / Math.max(0.5, speed.current || 1),
    ease: 'power2.out',
    alpha: 0,
    ...(floatUp ? { y: container.y - 26 } : {}),
  }).then(() => {
    container.removeFromParent();
    container.destroy({ children: true });
  }).catch(() => undefined);
};
