import { Application } from 'pixi.js';
import { shakeStage } from '../utils/fight/utils/stageAnimations';

const CRIT_SHAKE_INTENSITY = 6;
const CRIT_SHAKE_DURATION_MS = 180;

// Triggers a brief stage shake on critical hits when not seeking or disposed.
export const triggerCritScreenShake = (
  app: Application | null | undefined,
  speed: React.RefObject<number>,
  seeking: boolean,
  isCritical?: 1 | 0,
): void => {
  if (seeking || isCritical !== 1 || !app?.stage || app.stage.destroyed) {
    return;
  }

  void shakeStage(app, speed, CRIT_SHAKE_INTENSITY, CRIT_SHAKE_DURATION_MS);
};
