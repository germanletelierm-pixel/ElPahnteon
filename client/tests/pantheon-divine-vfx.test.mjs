import assert from 'node:assert/strict';
import {
  after, before, test,
} from 'node:test';
import { createServer } from 'vite';

let server;
let divineVfx;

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

test('getDivineVfxPalette returns distinct colors for Zeus, Hades poison, Ares, Athena, Apollo', () => {
  const zeus = divineVfx.getDivineVfxPalette('zeusLightning');
  const poison = divineVfx.getDivineVfxPalette('poison');
  const ares = divineVfx.getDivineVfxPalette('aresBleed');
  const athena = divineVfx.getDivineVfxPalette('athenaShield');
  const apollo = divineVfx.getDivineVfxPalette('apolloSun');

  assert.equal(zeus.label, '⚡');
  assert.notEqual(zeus.primary, poison.primary);
  assert.notEqual(ares.primary, athena.primary);
  assert.notEqual(apollo.primary, poison.primary);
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
