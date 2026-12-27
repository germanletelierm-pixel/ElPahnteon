import assert from 'node:assert/strict';
import {
  after, before, test,
} from 'node:test';
import {
  DEFAULT_FEMALE_HERO_APPEARANCE,
  DEFAULT_MALE_HERO_APPEARANCE,
  PANTHEON_ITEM_RARITY_ORDER,
} from '@labrute/core';
import { createServer } from 'vite';

let server;
let metrics;
let builder;
let animations;
let rigMod;

before(async () => {
  server = await createServer({
    configFile: false,
    ssr: {
      external: ['@labrute/core', '@labrute/prisma'],
    },
    optimizeDeps: {
      noDiscovery: true,
      entries: [],
    },
    server: {
      middlewareMode: true,
      watch: null,
      hmr: false,
    },
  });

  metrics = await server.ssrLoadModule('/src/pantheon/hero/heroMetrics.ts');
  builder = await server.ssrLoadModule('/src/pantheon/hero/heroSvgBuilder.ts');
  animations = await server.ssrLoadModule('/src/pantheon/hero/heroRigAnimations.ts');
  rigMod = await server.ssrLoadModule('/src/pantheon/hero/PantheonHeroPixiRig.ts');
});

after(async () => {
  await server?.close();
});

test('strict 11-layer Z-order, center x=100, footAnchorY=236, and weaponHandAnchor', () => {
  assert.equal(metrics.HERO_CENTER_X, 100);
  assert.equal(metrics.HERO_FOOT_ANCHOR_Y, 236);
  assert.equal(metrics.HERO_LAYER_ORDER.length, 11);

  assert.deepEqual([...metrics.HERO_LAYER_ORDER], [
    'groundShadow',
    'hairBack',
    'backArm',
    'backLeg',
    'torsoBase',
    'frontLeg',
    'equippedTorso',
    'headFace',
    'hairFront',
    'equippedHelmet',
    'frontArm',
  ]);

  const ctx = builder.createHeroRenderContext({
    appearance: {
      ...DEFAULT_MALE_HERO_APPEARANCE,
      hairStyle: 'wild_greek_curls',
    },
    equippedVisuals: {
      helmet: {
        templateKey: 'olympian_helm',
        rarity: 'legendary',
      },
      armor: {
        templateKey: 'olympian_cuirass',
        rarity: 'legendary',
      },
      amulet: {
        templateKey: 'zeus_pendant',
        rarity: 'epic',
      },
      ring: {
        templateKey: 'ares_signet',
        rarity: 'mythic',
      },
    },
    idPrefix: 'test-order',
  });

  const svg = builder.buildHeroInnerSvg(ctx);

  const layerPositions = metrics.HERO_LAYER_ORDER.map((name) => (
    svg.indexOf(`data-layer="${name}"`)
  ));

  for (let i = 0; i < layerPositions.length; i += 1) {
    assert.ok(layerPositions[i] >= 0, `Missing layer ${metrics.HERO_LAYER_ORDER[i]}`);

    if (i > 0) {
      assert.ok(
        layerPositions[i] > layerPositions[i - 1],
        `Layer order violated at ${metrics.HERO_LAYER_ORDER[i]}`,
      );
    }
  }

  assert.ok(svg.includes('data-anchor="weaponHandAnchor"'));
});

test('showHelmet toggles equipped helmet rendering and hair crown clipping', () => {
  const closedHelmet = {
    helmet: {
      templateKey: 'spartan_helm',
      rarity: 'rare',
    },
  };

  const ctxShown = builder.createHeroRenderContext({
    appearance: {
      ...DEFAULT_FEMALE_HERO_APPEARANCE,
      showHelmet: true,
    },
    equippedVisuals: closedHelmet,
    idPrefix: 'helm-on',
  });

  const ctxHidden = builder.createHeroRenderContext({
    appearance: {
      ...DEFAULT_FEMALE_HERO_APPEARANCE,
      showHelmet: false,
    },
    equippedVisuals: closedHelmet,
    idPrefix: 'helm-off',
  });

  assert.equal(ctxShown.hideHairCrown, true);
  assert.equal(ctxHidden.hideHairCrown, false);

  const svgShown = builder.buildHeroInnerSvg(ctxShown);
  const svgHidden = builder.buildHeroInnerSvg(ctxHidden);

  assert.ok(svgShown.includes('data-part="equipment-helmet"'));
  assert.ok(svgShown.includes('data-part="hair-front-clipped"'));
  assert.ok(!svgHidden.includes('data-part="equipment-helmet"'));
  assert.ok(svgHidden.includes('data-part="hair-front"'));
});

test('all 4 equipment slots evolve visibly across all 5 rarities', () => {
  const snapshots = new Set();

  for (const rarity of PANTHEON_ITEM_RARITY_ORDER) {
    const ctx = builder.createHeroRenderContext({
      appearance: {
        ...DEFAULT_MALE_HERO_APPEARANCE,
        showHelmet: true,
      },
      equippedVisuals: {
        helmet: {
          templateKey: 'olympian_helm',
          rarity,
        },
        armor: {
          templateKey: 'olympian_cuirass',
          rarity,
        },
        amulet: {
          templateKey: 'zeus_pendant',
          rarity,
        },
        ring: {
          templateKey: 'ares_signet',
          rarity,
        },
      },
      idPrefix: `rar-${rarity}`,
    });

    const layers = builder.buildHeroLayers(ctx);

    assert.ok(layers.equippedHelmet.includes(`data-rarity="${rarity}"`));
    assert.ok(layers.equippedTorso.includes(`data-rarity="${rarity}"`));
    assert.ok(layers.frontArm.includes(`data-rarity="${rarity}"`));
    snapshots.add(`${layers.equippedHelmet}|${layers.equippedTorso}|${layers.frontArm}`);
  }

  assert.equal(snapshots.size, PANTHEON_ITEM_RARITY_ORDER.length);
});

test('PantheonHeroPixiRig emits forward/reverse events, pauses, seeks, and destroys cleanly', () => {
  const removedCallbacks = [];

  const mockApp = {
    ticker: {
      add() {},
      remove(cb) {
        removedCallbacks.push(cb);
      },
    },
  };

  const speed = { current: 1 };

  const fighter = {
    id: 'rig-test-1',
    index: 1,
    team: 'L',
    name: 'TestHero',
    gender: 'male',
    rank: 11,
    level: 50,
    strength: 10,
    agility: 10,
    speed: 10,
    type: 'brute',
    maxHp: 200,
    hp: 200,
    weapons: {},
    skills: {},
    shield: false,
  };

  const rig = new rigMod.PantheonHeroPixiRig(mockApp, fighter, speed);

  assert.equal(rig.baseWidth, 50);
  assert.equal(rig.baseHeight, 80);
  assert.equal(rig.container.scale.x, 1);

  const fired = [];

  rig.on('slash:hit', () => fired.push('slash:hit'));
  rig.on('slash:end', () => fired.push('slash:end'));
  rig.setAnimation('slash', 0, false);
  rig.advanceByMs(600);
  assert.deepEqual(fired, ['slash:hit', 'slash:end']);

  // Verify pause stops frame progression.
  rig.setAnimation('win', 0, false);
  rig.pause();
  const pausedBefore = rig.capturePlaybackFrame();

  rig.advanceByMs(500);
  const pausedAfter = rig.capturePlaybackFrame();

  assert.equal(pausedAfter.frame, pausedBefore.frame);

  // Verify forward win:hand-raised and reverse win:start (mimic/reload).
  const winEvents = [];

  rig.on('win:hand-raised', () => winEvents.push('win:hand-raised'));
  rig.on('win:start', () => winEvents.push('win:start'));
  rig.play();
  rig.advanceByMs(450);
  assert.ok(winEvents.includes('win:hand-raised'));

  rig.animationSpeed = -2;
  rig.advanceByMs(500);
  assert.ok(winEvents.includes('win:start'));

  // Verify capture/render playback frame roundtrip.
  const snap = rig.capturePlaybackFrame();

  rig.setAnimation('death', 0, false);
  rig.renderPlaybackFrame(snap);
  assert.equal(rig.animation, snap.animation);

  // Verify death:drop fires.
  let dropped = false;

  rig.once('death:drop', () => {
    dropped = true;
  });
  rig.animationSpeed = 1;
  rig.setAnimation('death', 0, false);
  rig.advanceByMs(700);
  assert.equal(dropped, true);

  // Verify clean destroy releases ticker and leaves zero cached textures.
  rig.destroy();
  assert.equal(rig.container.destroyed, true);
  assert.equal(removedCallbacks.length, 1);
  assert.equal(rigMod.getHeroLimbTextureCacheSize(), 0);
});

test('heroRigAnimations collects trash and arrive markers cleanly', () => {
  const arriveStart = animations.collectCrossedEvents('arrive', -0.1, 0, 1);
  const arriveEnd = animations.collectCrossedEvents('arrive', 12, 15, 1);
  const trashEvents = animations.collectCrossedEvents('trash', 4, 12, 1);

  assert.deepEqual(arriveStart, ['arrive:start']);
  assert.deepEqual(arriveEnd, ['arrive:end']);
  assert.deepEqual(trashEvents, ['trash:trashed', 'trash:end']);
});

test('head crop uses expanded square viewBox and omits starter skirt/chest', () => {
  const headSvg = builder.buildHeroStandaloneSvg({
    appearance: DEFAULT_FEMALE_HERO_APPEARANCE,
    idPrefix: 'head',
    crop: 'head',
  });

  assert.ok(headSvg.includes('viewBox="35 16 130 130"'));
  assert.ok(!headSvg.includes('data-part="starter-skirt"'));
  assert.ok(!headSvg.includes('data-part="starter-chest"'));
});
