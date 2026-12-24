import { type Fighter, getPetVisualScale } from '@labrute/core';
import { Container, Graphics } from 'pixi.js';
import type { AnimationFighter } from '../utils/fight/utils/findFighter';

const PET_HP_BAR_WIDTH = 44;
const PET_HP_BAR_HEIGHT = 5;
const PET_HP_BAR_PADDING_Y = 14;
const DOG_BASE_HEIGHT = 55;
const PANTHER_MODEL_SCALE = 1.5;
const BEAR_BASE_HEIGHT = 95;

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

// Computes the local Y offset above a pet sprite, accounting for panther's 1.5x model scale.
export const getPetHpBarOffsetY = (
  petName: string | undefined,
  visualScale = 1,
): number => {
  const safeScale = Number.isFinite(visualScale) && visualScale > 0 ? visualScale : 1;

  if (petName === 'bear') {
    return -(BEAR_BASE_HEIGHT * safeScale + PET_HP_BAR_PADDING_Y);
  }

  if (petName === 'panther') {
    return -(DOG_BASE_HEIGHT * PANTHER_MODEL_SCALE * safeScale + PET_HP_BAR_PADDING_Y);
  }

  return -(DOG_BASE_HEIGHT * safeScale + PET_HP_BAR_PADDING_Y);
};

// Compensates parent container flipping/scaling so the pet HP bar is never mirrored.
export const syncPetHpBarOrientation = (fighter: AnimationFighter): void => {
  const bar = fighter.petHpBar;

  if (!bar || bar.container.destroyed) {
    return;
  }

  const parentScaleX = fighter.animation.container.scale.x;
  const parentScaleY = fighter.animation.container.scale.y;

  if (parentScaleX === 0 || parentScaleY === 0) {
    bar.container.visible = false;

    return;
  }

  const signX = Math.sign(parentScaleX) || 1;
  const absX = Math.abs(parentScaleX) || 1;
  const absY = Math.abs(parentScaleY) || 1;

  let visualScale = 1;

  if (fighter.size !== undefined) {
    visualScale = fighter.size;
  } else if (fighter.level > 0) {
    visualScale = getPetVisualScale(fighter.level);
  }

  bar.container.pivot.set(PET_HP_BAR_WIDTH / 2, 0);
  bar.container.scale.set(signX / absX, 1 / absY);
  bar.container.position.set(0, getPetHpBarOffsetY(fighter.name, visualScale) / absY);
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

  fighter.animation.container.addChild(barContainer);

  fighter.petHpBar = {
    container: barContainer,
    fill,
    maxWidth: PET_HP_BAR_WIDTH - 2,
  };

  syncPetHpBarOrientation(fighter);
};

// Updates the pet HP bar width, orientation, visibility, and color safely.
export const updatePetHpBar = (fighter: AnimationFighter): void => {
  const bar = fighter.petHpBar;

  if (!bar || bar.container.destroyed || bar.fill.destroyed) {
    return;
  }

  const ratio = fighter.maxHp > 0
    ? Math.max(0, Math.min(1, fighter.hp / fighter.maxHp))
    : 0;

  if (
    ratio <= 0
    || fighter.dead
    || !fighter.animation.seekPose.visible
    || !fighter.animation.container.visible
  ) {
    bar.container.visible = false;

    return;
  }

  syncPetHpBarOrientation(fighter);
  bar.container.visible = true;
  bar.fill
    .clear()
    .roundRect(1, 1, Math.max(1, bar.maxWidth * ratio), PET_HP_BAR_HEIGHT - 2, 1)
    .fill(getPetHpColor(ratio));
};
