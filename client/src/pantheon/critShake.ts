import type { Application } from 'pixi.js';

export const CRIT_SHAKE_BASE_Y = 0;
export const CRIT_SHAKE_INTENSITY = 6;
export const CRIT_SHAKE_DURATION_MS = 180;

type ActiveCritShake = {
  elapsedMs: number;
  durationMs: number;
  intensity: number;
  handler: () => void;
};

const activeShakes = new WeakMap<Application, ActiveCritShake>();

// Safely cancels any active screen shake and restores stage.y to CRIT_SHAKE_BASE_Y (0).
export const resetCritScreenShake = (app: Application | null | undefined): void => {
  if (!app) {
    return;
  }

  const state = activeShakes.get(app);

  if (state) {
    app.ticker?.remove(state.handler);
    activeShakes.delete(app);
  }

  if (app.stage && !app.stage.destroyed) {
    app.stage.y = CRIT_SHAKE_BASE_Y;
  }
};

// Triggers a brief stage shake on critical hits anchored to baseY = 0 so chained
// crits at high speeds (x2/x3) never drift the stage vertically.
export const triggerCritScreenShake = (
  app: Application | null | undefined,
  speed: React.RefObject<number>,
  seeking: boolean,
  isCritical?: 1 | 0,
): void => {
  if (seeking || isCritical !== 1 || !app?.stage || app.stage.destroyed) {
    return;
  }

  const currentSpeed = Math.max(1, speed.current || 1);
  const durationMs = Math.max(45, CRIT_SHAKE_DURATION_MS / currentSpeed);
  const existing = activeShakes.get(app);

  if (existing) {
    // Reuse the single listener and restart decay without sampling a mid-shake stage.y.
    existing.elapsedMs = 0;
    existing.durationMs = durationMs;
    existing.intensity = CRIT_SHAKE_INTENSITY;

    return;
  }

  const state: ActiveCritShake = {
    elapsedMs: 0,
    durationMs,
    intensity: CRIT_SHAKE_INTENSITY,
    handler: () => {
      if (!app.stage || app.stage.destroyed) {
        app.ticker?.remove(state.handler);
        activeShakes.delete(app);

        return;
      }

      const rawDeltaMs = app.ticker?.deltaMS;
      const fallbackDeltaMs = (1000 / 60) * (app.ticker?.deltaTime ?? 1);

      const stepMs = typeof rawDeltaMs === 'number' && Number.isFinite(rawDeltaMs) && rawDeltaMs > 0
        ? rawDeltaMs
        : fallbackDeltaMs;

      state.elapsedMs += stepMs;

      if (state.elapsedMs >= state.durationMs) {
        app.ticker?.remove(state.handler);
        activeShakes.delete(app);
        app.stage.y = CRIT_SHAKE_BASE_Y;

        return;
      }

      const decay = 1 - (state.elapsedMs / state.durationMs);

      app.stage.y = CRIT_SHAKE_BASE_Y
        + Math.sin(state.elapsedMs * 0.14) * state.intensity * decay;
    },
  };

  activeShakes.set(app, state);
  app.ticker?.add(state.handler);
};
