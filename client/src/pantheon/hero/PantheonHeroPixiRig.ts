import {
  extractHeroEquippedVisuals,
  FIGHTER_HEIGHT,
  FIGHTER_WIDTH,
  resolveBruteHeroAppearance,
  SkillId,
  type Fighter,
  type PantheonHeroAppearance,
  type PantheonHeroEquippedVisuals,
} from '@labrute/core';
import type { WeaponName } from '@labrute/prisma';
import type { Animation, SpeedRef } from 'labrute-pixi-fighter';
import {
  Application,
  Container,
  Graphics,
  Sprite,
  Texture,
  Ticker,
} from 'pixi.js';
import type { Spritesheets } from '../../utils/fight/utils/spritesheet';
import {
  getHeroRigPivots,
  HERO_CENTER_X,
  HERO_FOOT_ANCHOR_Y,
  HERO_VIEWBOX_HEIGHT,
  HERO_VIEWBOX_WIDTH,
} from './heroMetrics';
import {
  collectCrossedEvents,
  HERO_ANIMATION_SPECS,
  NEUTRAL_RIG_POSE,
  type HeroRigPose,
} from './heroRigAnimations';
import {
  buildHeroLimbSvgs,
  type HeroRigLimbKey,
} from './heroSvgBuilder';

const LIMB_KEYS: readonly HeroRigLimbKey[] = [
  'backHair',
  'backArm',
  'backLeg',
  'torso',
  'frontLeg',
  'head',
  'frontArm',
];

const HERO_COMBAT_VISUAL_SCALE = 1.2;
const HERO_SVG_HEIGHT_SPAN = HERO_FOOT_ANCHOR_Y - 30;
const RIG_BASE_SCALE = (FIGHTER_HEIGHT.brute * HERO_COMBAT_VISUAL_SCALE) / HERO_SVG_HEIGHT_SPAN;
const FPS_REF = 30;

type CachedLimbEntry = {
  textures: Record<HeroRigLimbKey, Texture>;
  refs: number;
};

const heroLimbTextureCache = new Map<string, CachedLimbEntry>();
const heroLimbInflightLoads = new Map<string, Promise<Record<HeroRigLimbKey, Texture>>>();

export const getHeroLimbTextureCacheSize = (): number => heroLimbTextureCache.size;

const destroyLimbTextureSet = (textures: Record<HeroRigLimbKey, Texture>): void => {
  for (const key of LIMB_KEYS) {
    textures[key]?.destroy(true);
  }
};

const releaseCachedLimbTextures = (cacheKey: string): void => {
  const entry = heroLimbTextureCache.get(cacheKey);

  if (!entry) {
    return;
  }

  entry.refs -= 1;

  if (entry.refs <= 0) {
    heroLimbTextureCache.delete(cacheKey);
    destroyLimbTextureSet(entry.textures);
  }
};

const makeHeroTextureCacheKey = (
  appearance: PantheonHeroAppearance,
  equippedVisuals: PantheonHeroEquippedVisuals | undefined,
): string => JSON.stringify({
  appearance,
  equippedVisuals: equippedVisuals ?? null,
});

const rasterizeSvgToTexture = (
  svgMarkup: string,
): Promise<Texture> => new Promise((resolve, reject) => {
  const img = new Image();
  const encoded = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgMarkup)}`;

  img.onload = () => {
    try {
      const canvas = document.createElement('canvas');

      canvas.width = HERO_VIEWBOX_WIDTH * 2;
      canvas.height = HERO_VIEWBOX_HEIGHT * 2;
      const ctx = canvas.getContext('2d');

      if (!ctx) {
        reject(new Error('Unable to acquire 2D canvas context for hero limb'));

        return;
      }

      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

      const texture = Texture.from({
        resource: canvas,
        scaleMode: 'linear',
      });

      resolve(texture);
    } catch (error) {
      reject(error);
    }
  };

  img.onerror = () => reject(new Error('Failed to rasterize Pantheon hero SVG limb'));
  img.src = encoded;
});

const resolveFighterHeroData = (fighter: Fighter): {
  appearance: PantheonHeroAppearance;
  equippedVisuals?: PantheonHeroEquippedVisuals;
} => {
  if (fighter.pantheonHero?.appearance) {
    return {
      appearance: fighter.pantheonHero.appearance,
      equippedVisuals: fighter.pantheonHero.equippedVisuals,
    };
  }

  return {
    appearance: resolveBruteHeroAppearance({
      id: fighter.id,
      name: fighter.name,
      gender: fighter.gender,
    }),
    equippedVisuals: extractHeroEquippedVisuals(undefined),
  };
};

export type RigPlaybackFrame = {
  animation: Animation;
  frame: number;
  airborne: boolean;
};

/**
 * Articulated 60 FPS PixiJS combat rig driven by the exact same modular SVG
 * layers as `<PantheonHeroSvg />`, anchored at the feet `(0, 0)` so all
 * divine auras and shadows track seamlessly across left/right teams.
 */
export class PantheonHeroPixiRig {
  readonly type: Fighter['type'];

  readonly name: Fighter['name'];

  readonly skills: Fighter['skills'];

  idleAnimation: Animation;

  animation: Animation = 'idle';

  seekPose: {
    animation: Animation;
    visible: boolean;
    airborne: boolean;
    hypnotised: boolean;
  };

  readonly baseWidth: number = FIGHTER_WIDTH.brute;

  readonly baseHeight: number = FIGHTER_HEIGHT.brute;

  readonly container: Container;

  shadow: Container;

  svgs: Sprite[] = [];

  speed: SpeedRef;

  loaded = false;

  readonly ready: Promise<void>;

  events: Record<string, ((event: string) => void)[]> = {};

  onceEvents: Record<string, ((event: string) => void)[]> = {};

  private readonly app: Application;

  private readonly spritesheets?: Spritesheets;

  private textureCacheKey: string | null = null;

  private readonly rigRoot: Container;

  private readonly hipPivot: Container;

  private readonly torsoPivot: Container;

  private readonly neckPivot: Container;

  private readonly backHairPivot: Container;

  private readonly backArmPivot: Container;

  private readonly frontArmPivot: Container;

  private readonly backLegPivot: Container;

  private readonly frontLegPivot: Container;

  private readonly weaponSlot: Container;

  private readonly shieldGraphic: Graphics;

  private readonly flashOverlay: Graphics;

  private readonly pivots: ReturnType<typeof getHeroRigPivots>;

  private weaponSprite: Sprite | null = null;

  private _weapon: WeaponName | null = null;

  private _shield = false;

  private _animationSpeed = 1;

  private paused = false;

  private destroyed = false;

  private frame = 0;

  private timeSec = 0;

  private airborne = false;

  private pendingWaiters: (() => void)[] = [];

  private readonly teamSign: 1 | -1;

  constructor(
    app: Application,
    fighter: Fighter,
    speed: SpeedRef,
    spritesheets?: Spritesheets,
    scale = 1,
  ) {
    this.app = app;
    this.spritesheets = spritesheets;
    this.type = fighter.type;
    this.name = fighter.name;
    this.skills = fighter.skills;
    this.speed = speed;
    this.idleAnimation = fighter.skills[SkillId.monk] ? 'monk' : 'idle';
    this._shield = fighter.shield;
    this.teamSign = fighter.team === 'L' ? 1 : -1;

    this.seekPose = {
      animation: this.idleAnimation,
      visible: true,
      airborne: false,
      hypnotised: false,
    };

    const { appearance, equippedVisuals } = resolveFighterHeroData(fighter);

    this.pivots = getHeroRigPivots(appearance.gender, appearance.bodyBuild);

    this.container = new Container();
    this.container.label = `pantheon-hero-${fighter.name}`;
    this.container.scale.set(this.teamSign * scale, scale);

    // Shadow child anchored at fighter feet (0, 0) for updateShadow.ts compatibility.
    this.shadow = new Container();

    const shadowEllipse = new Graphics()
      .ellipse(0, 0, 20, 5.5)
      .fill({
        color: 0x1a0e06,
        alpha: 0.42,
      });

    this.shadow.addChild(shadowEllipse);
    this.shadow.eventMode = 'none';
    this.container.addChild(this.shadow);

    // Root transform container inside container so aura & shadow stay pinned at (0, 0).
    this.rigRoot = new Container();
    this.rigRoot.scale.set(RIG_BASE_SCALE);
    this.rigRoot.eventMode = 'none';
    this.container.addChild(this.rigRoot);

    this.hipPivot = new Container();
    this.hipPivot.position.set(
      this.pivots.hip.x - HERO_CENTER_X,
      this.pivots.hip.y - HERO_FOOT_ANCHOR_Y,
    );
    this.rigRoot.addChild(this.hipPivot);

    const makePartPivot = (pt: { x: number; y: number }, parent: { x: number; y: number }) => {
      const c = new Container();

      c.position.set(pt.x - parent.x, pt.y - parent.y);

      return c;
    };

    this.backLegPivot = makePartPivot(this.pivots.hipBack, this.pivots.hip);
    this.frontLegPivot = makePartPivot(this.pivots.hipFront, this.pivots.hip);
    this.torsoPivot = makePartPivot(this.pivots.waist, this.pivots.hip);
    this.backHairPivot = makePartPivot(this.pivots.neck, this.pivots.waist);
    this.backArmPivot = makePartPivot(this.pivots.shoulderBack, this.pivots.waist);
    this.neckPivot = makePartPivot(this.pivots.neck, this.pivots.waist);
    this.frontArmPivot = makePartPivot(this.pivots.shoulderFront, this.pivots.waist);

    this.weaponSlot = new Container();
    this.weaponSlot.position.set(
      this.pivots.weaponHandAnchor.x - this.pivots.shoulderFront.x,
      this.pivots.weaponHandAnchor.y - this.pivots.shoulderFront.y,
    );

    this.shieldGraphic = new Graphics()
      .roundRect(-12, -20, 24, 40, 8)
      .fill({ color: 0x7c532c })
      .stroke({
        color: 0x3e2211,
        width: 3,
      })
      .circle(0, 0, 5.5)
      .fill({ color: 0xe2b74a });
    this.shieldGraphic.position.set(
      this.pivots.shieldAnchor.x - this.pivots.shoulderBack.x,
      this.pivots.shieldAnchor.y - this.pivots.shoulderBack.y,
    );
    this.shieldGraphic.visible = this._shield;

    this.flashOverlay = new Graphics()
      .ellipse(0, -100, 48, 86)
      .fill({
        color: 0xffffff,
        alpha: 0.75,
      });
    this.flashOverlay.alpha = 0;
    this.flashOverlay.eventMode = 'none';

    // Strict articulated Z-order matching PantheonHeroSvg layers 1..11.
    this.hipPivot.addChild(this.torsoPivot);
    this.torsoPivot.addChild(this.backHairPivot);
    this.torsoPivot.addChild(this.backArmPivot);
    this.hipPivot.addChild(this.backLegPivot);
    // Keep back leg behind torso while maintaining hip parenting via explicit order.
    this.hipPivot.setChildIndex(this.backLegPivot, 0);
    this.hipPivot.addChild(this.frontLegPivot);
    this.hipPivot.setChildIndex(this.frontLegPivot, 2);
    this.torsoPivot.addChild(this.neckPivot);
    this.torsoPivot.addChild(this.frontArmPivot);

    this.backArmPivot.addChild(this.shieldGraphic);
    this.frontArmPivot.addChild(this.weaponSlot);
    this.rigRoot.addChild(this.flashOverlay);

    this.ready = this.loadLimbTextures(appearance, equippedVisuals, fighter.id);
    this.app.ticker?.add(this.tick);
  }

  get animationSpeed(): number {
    return this._animationSpeed;
  }

  set animationSpeed(value: number) {
    this._animationSpeed = Number.isFinite(value) ? value : 1;
  }

  get baseAnimationSpeed(): number {
    return this._animationSpeed;
  }

  get shield(): boolean {
    return this._shield;
  }

  set shield(value: boolean) {
    this._shield = Boolean(value);
    this.shieldGraphic.visible = this._shield;
  }

  get weapon(): WeaponName | null {
    return this._weapon;
  }

  set weapon(value: WeaponName | null) {
    if (this._weapon === value) {
      return;
    }

    this._weapon = value;
    this.updateWeaponSprite(value);
  }

  setColors(_colors: Readonly<Record<string, string>>): void {
    // Modular SVG art already encodes calibrated 2-tone cel palettes.
  }

  private async loadLimbTextures(
    appearance: PantheonHeroAppearance,
    equippedVisuals: PantheonHeroEquippedVisuals | undefined,
    id: string,
  ): Promise<void> {
    if (typeof Image === 'undefined' || typeof document === 'undefined') {
      this.loaded = true;

      return;
    }

    const cacheKey = makeHeroTextureCacheKey(appearance, equippedVisuals);

    try {
      const existing = heroLimbTextureCache.get(cacheKey);

      let textures: Record<HeroRigLimbKey, Texture>;

      if (existing) {
        textures = existing.textures;
      } else {
        let inflight = heroLimbInflightLoads.get(cacheKey);

        if (!inflight) {
          const svgs = buildHeroLimbSvgs({
            appearance,
            equippedVisuals,
            idPrefix: `rig-${id}`,
          });

          inflight = Promise.all(
            LIMB_KEYS.map(async (key) => [key, await rasterizeSvgToTexture(svgs[key])] as const),
          ).then((pairs) => Object.fromEntries(pairs) as Record<HeroRigLimbKey, Texture>);

          heroLimbInflightLoads.set(cacheKey, inflight);
        }

        try {
          textures = await inflight;
        } finally {
          if (heroLimbInflightLoads.get(cacheKey) === inflight) {
            heroLimbInflightLoads.delete(cacheKey);
          }
        }

        const settled = heroLimbTextureCache.get(cacheKey);

        if (settled) {
          textures = settled.textures;
        } else {
          heroLimbTextureCache.set(cacheKey, {
            textures,
            refs: 0,
          });
        }
      }

      const activeEntry = heroLimbTextureCache.get(cacheKey);

      if (this.destroyed) {
        if (activeEntry && activeEntry.refs <= 0 && !heroLimbInflightLoads.has(cacheKey)) {
          heroLimbTextureCache.delete(cacheKey);
          destroyLimbTextureSet(activeEntry.textures);
        }

        return;
      }

      if (activeEntry) {
        activeEntry.refs += 1;
      }

      this.textureCacheKey = cacheKey;

      for (const key of LIMB_KEYS) {
        this.mountLimbSprite(key, textures[key]);
      }

      this.applyPose(NEUTRAL_RIG_POSE);
    } finally {
      this.loaded = true;
    }
  }

  private mountLimbSprite(key: HeroRigLimbKey, texture: Texture): void {
    const sprite = new Sprite(texture);

    sprite.eventMode = 'none';

    const pivotRef = {
      backHair: this.pivots.neck,
      backArm: this.pivots.shoulderBack,
      backLeg: this.pivots.hipBack,
      torso: this.pivots.waist,
      frontLeg: this.pivots.hipFront,
      head: this.pivots.neck,
      frontArm: this.pivots.shoulderFront,
    }[key];

    const parent = {
      backHair: this.backHairPivot,
      backArm: this.backArmPivot,
      backLeg: this.backLegPivot,
      torso: this.torsoPivot,
      frontLeg: this.frontLegPivot,
      head: this.neckPivot,
      frontArm: this.frontArmPivot,
    }[key];

    // Anchor at the anatomical joint inside the 200x260 coordinate space.
    sprite.anchor.set(
      pivotRef.x / HERO_VIEWBOX_WIDTH,
      pivotRef.y / HERO_VIEWBOX_HEIGHT,
    );
    sprite.scale.set(0.5);

    if (key === 'torso') {
      parent.addChildAt(sprite, Math.min(2, parent.children.length));
    } else if (key === 'backArm') {
      parent.addChildAt(sprite, 0);
    } else if (key === 'frontArm') {
      parent.addChildAt(sprite, 0);
    } else {
      parent.addChild(sprite);
    }

    this.svgs.push(sprite);
  }

  private updateWeaponSprite(weapon: WeaponName | null): void {
    if (this.weaponSprite) {
      this.weaponSprite.removeFromParent();
      this.weaponSprite.destroy();
      this.weaponSprite = null;
    }

    if (!weapon) {
      return;
    }

    const texture = this.spritesheets?.thrownWeapons?.textures[`${weapon}.png`];

    if (!texture) {
      return;
    }

    const sprite = new Sprite(texture);

    sprite.anchor.set(0.18, 0.52);
    sprite.scale.set(1.65);
    sprite.rotation = -0.55;
    sprite.eventMode = 'none';
    this.weaponSlot.addChild(sprite);
    this.weaponSprite = sprite;
  }

  private emit(event: string): void {
    const persistent = this.events[event];

    if (persistent) {
      for (const cb of [...persistent]) {
        cb(event);
      }
    }

    const onceList = this.onceEvents[event];

    if (onceList) {
      delete this.onceEvents[event];

      for (const cb of onceList) {
        cb(event);
      }
    }
  }

  private applyPose(p: HeroRigPose): void {
    if (this.destroyed) {
      return;
    }

    this.rigRoot.position.set(p.rootX, p.rootY);
    this.rigRoot.rotation = p.rootRot;
    this.torsoPivot.rotation = p.torsoRot;
    this.neckPivot.rotation = p.headRot;
    this.backHairPivot.rotation = p.headRot * 1.15;
    this.frontArmPivot.rotation = p.frontArmRot;
    this.backArmPivot.rotation = p.backArmRot;
    this.frontLegPivot.rotation = p.frontLegRot;
    this.backLegPivot.rotation = p.backLegRot;
    this.weaponSlot.rotation = p.weaponRot;
    this.weaponSlot.visible = p.weaponVisible;
    this.flashOverlay.alpha = p.flashAlpha;
  }

  private sampleCurrentPose(): HeroRigPose {
    const spec = HERO_ANIMATION_SPECS[this.animation] ?? HERO_ANIMATION_SPECS.idle;

    const progress = spec.duration > 0
      ? Math.max(0, Math.min(1, this.frame / spec.duration))
      : 0;

    return spec.sample(progress, this.timeSec);
  }

  /**
   * Advances the articulated rig by elapsed milliseconds (public for unit testing).
   */
  advanceByMs(elapsedMs: number): void {
    if (this.destroyed || this.paused) {
      return;
    }

    const effectiveSpeed = (this.speed.current ?? 1) * this._animationSpeed;

    if (effectiveSpeed === 0) {
      return;
    }

    const deltaSec = Math.max(0, elapsedMs) / 1000;
    const deltaFrames = deltaSec * FPS_REF * effectiveSpeed;

    this.timeSec += deltaSec * Math.abs(effectiveSpeed);

    const spec = HERO_ANIMATION_SPECS[this.animation] ?? HERO_ANIMATION_SPECS.idle;
    const prevFrame = this.frame;
    let nextFrame = prevFrame + deltaFrames;

    if (spec.loop) {
      if (nextFrame >= spec.duration) {
        const crossed = collectCrossedEvents(this.animation, prevFrame, spec.duration, 1);

        nextFrame %= spec.duration;
        this.frame = nextFrame;

        for (const ev of crossed) {
          this.emit(ev);
        }
      } else if (nextFrame < 0) {
        nextFrame = ((nextFrame % spec.duration) + spec.duration) % spec.duration;
        this.frame = nextFrame;
      } else {
        this.frame = nextFrame;

        const crossed = collectCrossedEvents(
          this.animation,
          prevFrame,
          nextFrame,
          deltaFrames >= 0 ? 1 : -1,
        );

        for (const ev of crossed) {
          this.emit(ev);
        }
      }
    } else {
      const clamped = Math.max(0, Math.min(spec.duration, nextFrame));

      this.frame = clamped;

      const crossed = collectCrossedEvents(
        this.animation,
        prevFrame,
        clamped,
        deltaFrames >= 0 ? 1 : -1,
      );

      for (const ev of crossed) {
        this.emit(ev);
      }
    }

    this.applyPose(this.sampleCurrentPose());
  }

  private readonly tick = (ticker: Ticker): void => {
    this.advanceByMs(ticker.elapsedMS);
  };

  setAnimation(animation: Animation, frame = 0, seeking = false): void {
    this.idleAnimation = this.skills[SkillId.monk] ? 'monk' : 'idle';
    const resolvedAnim = animation === 'idle' ? this.idleAnimation : animation;
    const spec = HERO_ANIMATION_SPECS[resolvedAnim] ?? HERO_ANIMATION_SPECS.idle;

    this.animation = resolvedAnim;
    this.seekPose.animation = resolvedAnim;
    this.frame = Math.max(0, Math.min(spec.duration, frame));

    if (seeking) {
      this.applyPose(spec.sample(spec.loop ? 0 : 1, this.timeSec));

      return;
    }

    this.paused = false;
    this.applyPose(this.sampleCurrentPose());

    // Fire frame-0 markers immediately on forward entry (e.g., arrive:start / win:start).
    if (this._animationSpeed >= 0 && this.frame === 0) {
      for (const marker of spec.events) {
        if (marker.frame === 0) {
          this.emit(marker.event);
        }
      }
    }
  }

  capturePlaybackFrame(): RigPlaybackFrame {
    return {
      animation: this.animation,
      frame: this.frame,
      airborne: this.airborne,
    };
  }

  renderPlaybackFrame(playback: RigPlaybackFrame): void {
    this.animation = playback.animation;
    this.frame = playback.frame;
    this.airborne = playback.airborne;
    this.seekPose.animation = playback.animation;
    this.seekPose.airborne = playback.airborne;
    this.applyPose(this.sampleCurrentPose());
  }

  once = (event: string, callback: (e: string) => void): void => {
    if (!this.onceEvents[event]) {
      this.onceEvents[event] = [];
    }

    this.onceEvents[event].push(callback);
  };

  on = (event: string, callback: (e: string) => void): void => {
    if (!this.events[event]) {
      this.events[event] = [];
    }

    this.events[event].push(callback);
  };

  play = (): void => {
    this.paused = false;
  };

  pause = (): void => {
    this.paused = true;
  };

  waitForEvent = (event: string): Promise<void> => {
    if (this.destroyed) {
      return Promise.resolve();
    }

    return new Promise<void>((resolve) => {
      const done = () => {
        this.pendingWaiters = this.pendingWaiters.filter((fn) => fn !== done);
        resolve();
      };

      this.pendingWaiters.push(done);
      this.once(event, done);
    });
  };

  setAirborn = (airborn: boolean, seeking = false): void => {
    this.airborne = airborn;
    this.seekPose.airborne = airborn;

    if (!seeking) {
      this.shadow.visible = !airborn;
    }
  };

  destroy = (): void => {
    if (this.destroyed) {
      return;
    }

    this.destroyed = true;
    this.app.ticker?.remove(this.tick);

    for (const resolve of [...this.pendingWaiters]) {
      resolve();
    }

    this.pendingWaiters = [];
    this.events = {};
    this.onceEvents = {};

    if (this.weaponSprite) {
      this.weaponSprite.destroy();
      this.weaponSprite = null;
    }

    if (this.textureCacheKey !== null) {
      releaseCachedLimbTextures(this.textureCacheKey);
      this.textureCacheKey = null;
    }

    if (!this.container.destroyed) {
      this.container.removeFromParent();
      this.container.destroy({ children: true });
    }
  };
}
