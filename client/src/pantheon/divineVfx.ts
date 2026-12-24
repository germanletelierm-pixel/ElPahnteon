import { PantheonDivineVfx } from '@labrute/core';
import {
  Application, Container, Graphics, Text, Ticker,
} from 'pixi.js';
import type { AnimationFighter } from '../utils/fight/utils/findFighter';
import { getFightClock } from '../utils/fight/utils/FightClock';
import { tween } from '../utils/fight/utils/tween';

export const ZEUS_BOLT_SEGMENTS = 7;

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
    case 'aresBleed':
    case 'aresFury':
      return {
        primary: 0xe53935,
        secondary: 0xff1744,
      };
    case 'athenaShield':
      return {
        primary: 0x42a5f5,
        secondary: 0xffd54f,
      };
    case 'apolloSun':
    case 'apolloFlare':
      return {
        primary: 0xffd54f,
        secondary: 0xffa726,
      };
    case 'gaiaRoots':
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
    fighter.divineAuraContainer.destroy({ children: true });
    fighter.divineAuraContainer = undefined;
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

export const attachShiningDivineAura = (
  app: Application,
  fighter: AnimationFighter,
  speed: React.RefObject<number>,
): void => {
  if (!fighter.divine?.shiningArmor || !app.stage || app.stage.destroyed) {
    return;
  }

  if (fighter.divineAuraContainer) {
    return;
  }

  const aura = new Container();
  const outer = new Graphics();
  const inner = new Graphics();
  const centerY = -fighter.animation.baseHeight * 0.48;

  outer.ellipse(0, centerY, 34, 48).fill({
    color: 0xffd700,
    alpha: 0.22,
  });
  outer.ellipse(0, centerY, 34, 48).stroke({
    color: 0xfff8e1,
    width: 2,
    alpha: 0.55,
  });

  inner.ellipse(0, centerY, 24, 36).fill({
    color: 0xfff59d,
    alpha: 0.25,
  });

  aura.addChild(outer);
  aura.addChild(inner);
  aura.eventMode = 'none';
  aura.zIndex = -2;

  let elapsed = 0;

  const update = (ticker: Ticker) => {
    if (aura.destroyed || fighter.animation.container.destroyed) {
      app.ticker.remove(update);

      return;
    }

    const currentSpeed = speed.current ?? 1;

    if (currentSpeed <= 0 || fighter.dead) {
      aura.visible = !fighter.dead && fighter.animation.seekPose.visible;

      return;
    }

    elapsed += (Math.max(0, ticker.elapsedMS) / 1000) * currentSpeed;
    const pulse = 0.85 + (0.15 * Math.sin(elapsed * 4.2));

    aura.alpha = pulse;
    outer.scale.set(0.95 + (0.08 * Math.sin(elapsed * 3.1)));
    inner.scale.set(0.94 + (0.06 * Math.cos(elapsed * 4.5)));
  };

  aura.once('destroyed', () => {
    app.ticker.remove(update);
  });

  fighter.animation.container.addChildAt(aura, 0);
  fighter.divineAuraContainer = aura;
  app.ticker.add(update);
};

export const playZeusLightningVfx = (
  app: Application,
  target: AnimationFighter,
  speed: React.RefObject<number>,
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
  const points = generateLightningPoints(targetX, 0, targetX, targetY, ZEUS_BOLT_SEGMENTS, 20);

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
    color: 0x29b6f6,
    width: 7,
    alpha: 0.78,
  });
  coreBolt.stroke({
    color: 0xffffff,
    width: 2.5,
    alpha: 1,
  });

  container.addChild(glowBolt);
  container.addChild(coreBolt);

  // Radial electric sparks at impact point.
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

export const playDivineStatusVfx = (
  app: Application,
  target: AnimationFighter,
  kind: PantheonDivineVfx,
  speed: React.RefObject<number>,
): void => {
  if (!app.stage || app.stage.destroyed) {
    return;
  }

  if (kind === 'zeusLightning') {
    playZeusLightningVfx(app, target, speed);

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

  if (kind === 'athenaShield') {
    const dir = target.team === 'L' ? 1 : -1;

    graphic.poly([
      dir * 14, -26,
      dir * 26, -12,
      dir * 26, 12,
      dir * 14, 26,
      dir * 2, 12,
      dir * 2, -12,
    ]).fill({
      color: palette.primary,
      alpha: 0.35,
    }).stroke({
      color: palette.secondary,
      width: 2.5,
      alpha: 0.95,
    });
  } else if (kind === 'aresBleed' || kind === 'aresFury') {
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
  } else if (kind === 'poseidonWave') {
    graphic.arc(0, 0, 26, -Math.PI * 0.65, Math.PI * 0.65)
      .stroke({
        color: palette.primary,
        width: 4,
        alpha: 0.9,
      });
    graphic.arc(4, 0, 18, -Math.PI * 0.55, Math.PI * 0.55)
      .stroke({
        color: palette.secondary,
        width: 2,
        alpha: 0.85,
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
