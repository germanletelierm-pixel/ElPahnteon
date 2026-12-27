import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  after, before, test,
} from 'node:test';
import { createServer } from 'vite';

let server;
let divineVfx;
let auraSprites;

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
  divineVfx = await server.ssrLoadModule('/src/pantheon/divineVfx.ts');
  auraSprites = await server.ssrLoadModule('/src/pantheon/auraSprites.ts');
});

after(async () => {
  await server?.close();
});

test('generateLightningPoints produces deterministic zigzag spanning top to target', () => {
  const pts = divineVfx.generateLightningPoints(100, 0, 100, 150, 7, 18);

  assert.equal(pts.length, 8);
  assert.deepEqual(pts[0], {
    x: 100,
    y: 0,
  });
  assert.deepEqual(pts[pts.length - 1], {
    x: 100,
    y: 150,
  });

  assert.ok(pts.slice(1, -1).some((p) => p.x !== 100));
});

test('getDivineVfxPalette returns distinct colors for all Phase 3.5 divine events', () => {
  const zeusStrike = divineVfx.getDivineVfxPalette('zeus_lightning_strike');
  const zeusCounter = divineVfx.getDivineVfxPalette('zeus_lightning_counter');
  const poison = divineVfx.getDivineVfxPalette('poison');
  const hellfire = divineVfx.getDivineVfxPalette('hades_hellfire');
  const ares = divineVfx.getDivineVfxPalette('aresBleed');
  const athena = divineVfx.getDivineVfxPalette('athena_aegis_block');
  const apollo = divineVfx.getDivineVfxPalette('apollo_solar_beam');
  const poseidon = divineVfx.getDivineVfxPalette('poseidon_tidal_wave');
  const gaia = divineVfx.getDivineVfxPalette('gaia_roots');

  assert.equal(zeusStrike.label, '⚡');
  assert.equal(zeusCounter.label, '⚡');
  assert.notEqual(zeusStrike.primary, poison.primary);
  assert.notEqual(ares.primary, athena.primary);
  assert.notEqual(apollo.primary, poison.primary);
  assert.notEqual(poseidon.primary, hellfire.primary);
  assert.notEqual(gaia.primary, hellfire.primary);
});

test('syncDivineStatusVisuals is a strict no-op during seeking mode', () => {
  const forbiddenApp = new Proxy({}, {
    get() {
      throw new Error('Seeking must not touch app');
    },
  });

  divineVfx.syncDivineStatusVisuals(forbiddenApp, {
    paralyzed: true,
    dead: false,
  }, true);
});

test('getGodAuraStyle returns unique motifs and palettes for all 7 gods', () => {
  const gods = ['zeus', 'ares', 'gaia', 'apollo', 'hades', 'athena', 'poseidon'];
  const motifs = new Set();
  const primaries = new Set();

  for (const god of gods) {
    const style = divineVfx.getGodAuraStyle(god);

    assert.equal(style.god, god);
    motifs.add(style.motif);
    primaries.add(style.primary);
  }

  assert.equal(motifs.size, 7);
  assert.equal(primaries.size, 7);
});

test('VF-1: all 7 god aura spritesheets have padding, calibration, and stay <= 4096px wide', () => {
  const spriteGods = ['zeus', 'ares', 'gaia', 'apollo', 'hades', 'athena', 'poseidon'];

  for (const god of spriteGods) {
    const spec = auraSprites.getPantheonAuraSprite(god);

    assert.ok(spec, `Expected spritesheet spec for ${god}`);
    assert.ok(spec.frameCount >= 16);
    assert.ok(spec.frameWidth * spec.frameCount <= 4096, `${god} exceeds WebGL 4096px width cap`);
    assert.ok(spec.footAnchorRatio >= 0.74 && spec.footAnchorRatio < 0.96);
    assert.equal(typeof spec.centerOffsetX, 'number');
    assert.ok(spec.uiScale >= 1 && spec.uiScale <= 1.25);
    assert.ok(spec.fightScale >= 1.8 && spec.fightScale <= 2.3);

    const diskPath = path.resolve('public', spec.src.replace(/^\//, ''));

    assert.ok(fs.existsSync(diskPath), `Missing WebP asset on disk: ${diskPath}`);
  }

  const poseidon = auraSprites.getPantheonAuraSprite('poseidon');

  assert.equal(poseidon.frameWidth, 252);
  assert.equal(poseidon.frameHeight, 340);
  assert.equal(poseidon.frameCount, 16);
  assert.ok(poseidon.frameWidth * poseidon.frameCount <= 4096);
  assert.equal(auraSprites.getPantheonAuraSprite(null), null);
});

test('VF-6.3 & VF-6.4: calibrated centering bounds and majestic speed for hades/athena', () => {
  const spriteGods = ['zeus', 'ares', 'gaia', 'apollo', 'hades', 'athena', 'poseidon'];

  for (const god of spriteGods) {
    const spec = auraSprites.getPantheonAuraSprite(god);

    assert.ok(
      Math.abs(spec.centerOffsetX) <= 3,
      `${god} centerOffsetX out of calibrated bounds: ${spec.centerOffsetX}`,
    );
    assert.ok(
      spec.footAnchorRatio >= 0.72 && spec.footAnchorRatio <= 0.94,
      `${god} footAnchorRatio out of bounds: ${spec.footAnchorRatio}`,
    );
  }

  const zeus = auraSprites.getPantheonAuraSprite('zeus');
  const ares = auraSprites.getPantheonAuraSprite('ares');
  const gaia = auraSprites.getPantheonAuraSprite('gaia');
  const hades = auraSprites.getPantheonAuraSprite('hades');
  const athena = auraSprites.getPantheonAuraSprite('athena');

  for (const slow of [hades, athena]) {
    const cycleSec = slow.frameCount / slow.fps;

    assert.ok(slow.fps >= 6 && slow.fps <= 8, `${slow.god} fps expected in [6, 8]: ${slow.fps}`);
    assert.ok(cycleSec >= 2.4 && cycleSec <= 2.85, `${slow.god} cycle out of range: ${cycleSec}`);
    assert.ok(slow.fps < zeus.fps && slow.fps < ares.fps && slow.fps < gaia.fps);
  }
});

test('F4.2-3: destroyDivineFighterVisuals preserves cached textures and clears callbacks', () => {
  const destroyedOpts = [];

  const fighter = {
    divineAuraContainer: {
      removeFromParent() {},
      destroy(opts) {
        destroyedOpts.push(opts);
      },
    },
    divineAuraSetTime: () => {},
  };

  divineVfx.destroyDivineFighterVisuals(fighter);

  assert.equal(fighter.divineAuraContainer, undefined);
  assert.equal(fighter.divineAuraSetTime, undefined);
  assert.deepEqual(destroyedOpts[0], {
    children: true,
    texture: false,
    textureSource: false,
  });
});
