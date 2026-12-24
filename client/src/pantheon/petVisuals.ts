import { Fighter, getPetVisualScale } from '@labrute/core';
import { Container, Graphics } from 'pixi.js';
import { AnimationFighter } from '../utils/fight/utils/findFighter';

const PET_HP_BAR_WIDTH = 44;
const PET_HP_BAR_HEIGHT = 5;

const getPetHpColor = (ratio: number): number => {
  if (ratio > 0.5) {
    return 0x4caf50;
  }

  if (ratio > 0.25) {
    return 0xffc107;
  }

  return 0xf44336;
};

// Resolves visual display scale including Pantheon pet growth milestones (15/30/45).
export const resolvePetDisplayScale = (fighter: Fighter): number => {
  if (fighter.size !== undefined) {
    return fighter.size;
  }

  if (fighter.type === 'pet' && fighter.level > 0) {
    return getPetVisualScale(fighter.level);
  }

  return 1;
};

// Attaches a compact world-space HP bar above a pet sprite container.
export const attachPetHpBar = (fighter: AnimationFighter): void => {
  if (fighter.type !== 'pet' || fighter.petHpBar) {
    return;
  }

  const barContainer = new Container();

  const background = new Graphics()
    .roundRect(0, 0, PET_HP_BAR_WIDTH, PET_HP_BAR_HEIGHT, 2)
    .fill(0x1f1f1f);

  const fill = new Graphics()
    .roundRect(1, 1, PET_HP_BAR_WIDTH - 2, PET_HP_BAR_HEIGHT - 2, 1)
    .fill(getPetHpColor(1));

  background.alpha = 0.85;
  barContainer.addChild(background, fill);
  barContainer.eventMode = 'none';
  barContainer.zIndex = 200;

  const baseHeight = fighter.name === 'bear' ? 95 : 55;

  barContainer.position.set(-PET_HP_BAR_WIDTH / 2, -baseHeight);
  fighter.animation.container.addChild(barContainer);

  fighter.petHpBar = {
    container: barContainer,
    fill,
    maxWidth: PET_HP_BAR_WIDTH - 2,
  };
};

// Updates the pet HP bar width and color safely (no-op during seeking or headless tests).
export const updatePetHpBar = (fighter: AnimationFighter): void => {
  const bar = fighter.petHpBar;

  if (!bar || bar.container.destroyed || bar.fill.destroyed) {
    return;
  }

  const ratio = fighter.maxHp > 0
    ? Math.max(0, Math.min(1, fighter.hp / fighter.maxHp))
    : 0;

  if (ratio <= 0 || fighter.dead) {
    bar.container.visible = false;

    return;
  }

  bar.container.visible = true;
  bar.fill
    .clear()
    .roundRect(1, 1, Math.max(1, bar.maxWidth * ratio), PET_HP_BAR_HEIGHT - 2, 1)
    .fill(getPetHpColor(ratio));
};
