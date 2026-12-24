import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import {
  CRIT_SHAKE_BASE_Y,
  resetCritScreenShake,
  triggerCritScreenShake,
} from '../src/pantheon/critShake.ts';
import {
  attachPetHpBar,
  getPetHpBarOffsetY,
  syncPetHpBarOrientation,
  updatePetHpBar,
} from '../src/pantheon/petVisuals.ts';

const createMockApp = () => {
  const listeners = new Set();

  return {
    stage: {
      y: 0,
      destroyed: false,
    },
    ticker: {
      deltaMS: 16.67,
      deltaTime: 1,
      add(fn) {
        listeners.add(fn);
      },
      remove(fn) {
        listeners.delete(fn);
      },
      step(ms) {
        this.deltaMS = ms;
        for (const fn of [...listeners]) {
          fn();
        }
      },
      get listenerCount() {
        return listeners.size;
      },
    },
  };
};

const createMockPetFighter = (overrides = {}) => ({
  type: 'pet',
  name: 'dog1',
  team: 'L',
  level: 1,
  size: 1,
  hp: 100,
  maxHp: 100,
  dead: false,
  petHpBar: undefined,
  animation: {
    container: {
      scale: {
        x: -1,
        y: 1,
      },
      visible: true,
      addChild() {},
    },
    seekPose: {
      visible: true,
    },
  },
  ...overrides,
});

test('critShake anchors to baseY=0 across chained crits at x3 and resets cleanly', () => {
  const app = createMockApp();
  const speed = { current: 3 };

  triggerCritScreenShake(app, speed, false, 1);
  assert.equal(app.ticker.listenerCount, 1);

  // Advance partway into shake so stage.y is displaced, then trigger a chained crit.
  app.ticker.step(10);
  const midShakeY = app.stage.y;

  assert.notEqual(midShakeY, CRIT_SHAKE_BASE_Y);

  triggerCritScreenShake(app, speed, false, 1);
  // Single ticker handler reused instead of stacking listeners.
  assert.equal(app.ticker.listenerCount, 1);

  // Step past full shake duration and verify zero residual drift.
  app.ticker.step(200);
  assert.equal(app.stage.y, CRIT_SHAKE_BASE_Y);
  assert.equal(app.ticker.listenerCount, 0);

  // Mid-shake reset immediately restores stage.y = 0 and detaches ticker.
  triggerCritScreenShake(app, speed, false, 1);
  app.ticker.step(12);
  resetCritScreenShake(app);
  assert.equal(app.stage.y, CRIT_SHAKE_BASE_Y);
  assert.equal(app.ticker.listenerCount, 0);
});

test('petVisuals compensates container.scale.x mirroring and scales panther height', () => {
  const dog = createMockPetFighter({
    name: 'dog1',
    animation: {
      container: {
        scale: {
          x: -1,
          y: 1,
        },
        visible: true,
        addChild() {},
      },
      seekPose: {
        visible: true,
      },
    },
  });

  attachPetHpBar(dog);
  assert.ok(dog.petHpBar);
  assert.equal(dog.petHpBar.container.scale.x, -1);
  assert.equal(dog.animation.container.scale.x * dog.petHpBar.container.scale.x, 1);
  assert.equal(dog.petHpBar.container.pivot.x, 22);

  // Flipping the pet dynamically updates bar orientation back to +1 world X.
  dog.animation.container.scale.x = 1;
  syncPetHpBarOrientation(dog);
  assert.equal(dog.petHpBar.container.scale.x, 1);
  assert.equal(dog.animation.container.scale.x * dog.petHpBar.container.scale.x, 1);

  // Panther uses dog model with 1.5x modelScale (55 * 1.5 * visualScale + 14).
  assert.equal(getPetHpBarOffsetY('dog1', 1), -69);
  assert.equal(getPetHpBarOffsetY('panther', 1), -(55 * 1.5 + 14));
  assert.equal(getPetHpBarOffsetY('panther', 1.3), -(55 * 1.5 * 1.3 + 14));
  assert.equal(getPetHpBarOffsetY('bear', 1), -(95 + 14));
});

test('petVisuals hides HP bar when pet dies or is eaten (seekPose.visible=false)', () => {
  const pet = createMockPetFighter();

  attachPetHpBar(pet);
  assert.equal(pet.petHpBar.container.visible, true);

  pet.dead = true;
  updatePetHpBar(pet);
  assert.equal(pet.petHpBar.container.visible, false);

  pet.dead = false;
  pet.animation.seekPose.visible = false;
  updatePetHpBar(pet);
  assert.equal(pet.petHpBar.container.visible, false);
});

test('Fight.end skips win animation for dead fighters (prevents post-mortem zombie)', () => {
  const source = readFileSync(new URL('../src/utils/fight/Fight.ts', import.meta.url), 'utf8');

  assert.match(source, /if\s*\(\s*fighter\.dead\s*\|\|\s*!fighter\.animation\.seekPose\.visible\s*\)/);
  assert.match(source, /pet\.dead\s*=\s*true;\s*\r?\n\s*pet\.animation\.seekPose\.visible\s*=\s*false;\s*\r?\n\s*updatePetHpBar\(pet\);/);
});
