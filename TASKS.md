# TASKS — Fase 0 y Fase 1

Checklist atómico. Tras cada tarea: `pnpm compile`, check de `client`, ESLint en archivos tocados, tests focalizados y `git commit`.

## Fase 0 — Despegue y entorno local
- [x] **F0-1**: Instalar dependencias (`pnpm install`), crear `server/.env` (ignorado por Git) y documentar comandos locales en `DEV_NOTES.md`.
- [x] **F0-2**: Verificar compilación (`pnpm compile`, client type-check, client build) y tests base de combate (`fight-determinism`, `fight-reload`, `fight-rewind`, `fight-credit`, `fight-clock`).
- [x] **F0-3**: Crear rama `feat/fase-1-combate-2` y commitear estructura base (`AGENTS.md`, `.agent/skills/`, `PRD.md`, `TASKS.md`, `DEV_NOTES.md`).
- [x] **F0-4**: Conectar PostgreSQL 18 local (`localhost:3306`), crear BD `labrute`, `etwin` y `labrute_observation_test`, ejecutar `pnpm db:sync:dev`, `pnpm db:seed:dev`, `pnpm eternaltwin db sync` y pasar los 4 tests de integración de `fight-credit.test.mjs`.

## Fase 1 — Combate 2.0 y Calidad de Vida (`feat/fase-1-combate-2`)
- [x] **F1-1**: Núcleo compartido `core/src/pantheon/combat.ts` + velocidad de combate `x1 / x2 / x3` en servidor (`Users.ts`) y cliente (`FightComponent.tsx` / `UserView.tsx`) + tests unitarios.
- [x] **F1-2**: Combates ilimitados con cooldown autoritativo de **5s** por bruto en servidor (`server/src/pantheon/fightCooldown.ts` + hook en `controllers/Fights.ts`) + tests unitarios.
- [x] **F1-3**: Cinturón táctico de máx. **12 armas en orden estricto** (`server/src/pantheon/weaponBelt.ts` + hook `pantheon?.enabled` en `generateFight.ts`, `getFighters.ts`, `fightMethods.ts`) + tests unitarios.
- [x] **F1-4**: Reforma total de mascotas: límites `3/2/1/0` por modo, niveles `1–50` con escalado, escala visual en `15/30/45`, victoria post-mortem (`server/src/pantheon/petReform.ts`) y barra de vida en canvas (`client/src/pantheon/petVisuals.ts`) + tests unitarios.
- [x] **F1-5**: Muñeco de entrenamiento sin XP/oro/créditos (`server/src/pantheon/trainingDummy.ts` + `POST /api/pantheon/training-dummy`) y críticos con **screen shake** (`client/src/pantheon/critShake.ts`) + auditoría final `pantheon-supervisor`.
