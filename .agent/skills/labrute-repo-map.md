# Skill: LaBrute Repo Map

Mapa real verificado de `Zenoo/labrute` (v2.104.9, commit base `2c2c0a05`).

## Workspaces (`pnpm-workspace.yaml`)

| Workspace | Paquete | Responsabilidad | Salida |
| --- | --- | --- | --- |
| `prisma/` | `@labrute/prisma` | Cliente Prisma generado (NO editar manualmente) | Generado |
| `core/` | `@labrute/core` | Reglas compartidas, catálogos, constantes, tipos y errores | `core/lib` |
| `server/` | `@labrute/server` | API Express, Prisma, simulador de combate, cron `dailyJob.ts` | `server/lib` |
| `client/` | `@labrute/client` | React 19, MUI, Vite 8, PixiJS v8, `@pixi/sound`, i18next | `client/build` |

Módulos Pantheon nuevos (aislados del motor base):
- `core/src/pantheon/` (re-exportado manualmente desde `core/src/index.ts` con extensión `.js`)
- `server/src/pantheon/`
- `client/src/pantheon/`

## Rutas clave del motor base

### Simulador de combate (servidor)
- `server/src/controllers/Fights.ts` — creación y lectura de combates (`POST` / `GET`).
- `server/src/utils/fight/generateFight.ts` — orquestador `generateFight` / `generateFightWithRetry`, tipos `DetailedFighter` y `DetailedFight`.
- `server/src/utils/fight/getFighters.ts` — construye luchadores, stats, armas, skills y mascotas.
- `server/src/utils/fight/fightMethods.ts` — loop de turno, selección de armas/supers, ataques, `checkDeaths`, `playFighterTurn`.
- `server/src/utils/fight/getDamage.ts` — cálculo de daño y modificadores.
- `server/src/utils/fight/getFighterStat.ts` — lectura de stats derivadas.
- `server/src/utils/fight/fightRewind.ts` — snapshots y rewind de servidor.
- `server/src/utils/fight/claimFightCredit.ts` — gasto atómico de créditos diarios legacy.
- `server/tests/fight-determinism.test.mjs` — 6 hashes SHA-256 golden del simulador base.

### Reglas compartidas (`core/src/`)
- `core/src/types.ts` — contratos API, `Fighter`, `StepType`, `FightStep`.
- `core/src/constants.ts` — `FIGHTS_PER_DAY`, `BASE_FIGHTER_STATS`, `FIGHTER_HEIGHT`, etc.
- `core/src/brute/pets.ts`, `skills.ts`, `weapons.ts` — catálogos y multiplicadores.
- `core/src/brute/getMaxFightsPerDay.ts`, `getFightsLeft.ts` — cuota diaria legacy.
- `core/src/brute/calculatedBrute.ts` — stats calculadas y modificadores.

### Base de datos (Prisma / PostgreSQL)
- Fuente: `server/prisma/schema.prisma` (1313 líneas, 318 migraciones en `server/prisma/migrations/`).
- Generado: `prisma/` (raíz).
- Utilidad de bloqueo transaccional: `server/src/utils/lock.ts`.
- Entorno local Windows: servicio `postgresql-x64-18` escuchando en `localhost:3306` (no Docker Desktop).

### Renderizado 2D (PixiJS v8)
- `client/src/components/Arena/FightComponent.tsx` — canvas, controles de velocidad/pausa/scrubber/audio.
- `client/src/utils/fight/setupFight.ts` — inicialización de escena, luchadores y HUD.
- `client/src/utils/fight/Fight.ts` — reproducción de `StepType`, daño, efectos, seek y `renderState()`.
- `client/src/utils/fight/FighterHolder.ts` — pose y animación de cuerpos.
- `client/src/utils/fight/utils/FightClock.ts` — timeline GSAP sincronizado y contenedores `transient()`.
- `client/src/utils/fight/utils/stageAnimations.ts` — `shakeStage(app, speed, intensity, duration)`.
- `client/src/utils/fight/utils/FightReversal.ts` — grabación visual para rewind.
- `client/src/utils/fight/utils/fightSnapshot.ts` — snapshot lógico para seek.
- Vistas: `client/src/views/FightView.tsx`, `client/src/views/mobile/FightMobileView.tsx`, `client/src/views/UserView.tsx`.

### Endpoints HTTP
- Servidor: `server/src/routes.ts`, `server/src/controllers/*` (p. ej. `Users.ts`, `Fights.ts`).
- Cliente: `client/src/utils/Server.ts`, `client/src/utils/Fetch.ts`.

## Comandos exactos (PowerShell / raíz)

| Acción | Comando |
| --- | --- |
| Compilar `prisma`/`core`/`server` | `pnpm compile` |
| Type-check `client` | `pnpm --filter @labrute/client run compile` |
| Bundle `client` | `pnpm --filter @labrute/client run build` |
| Tests servidor (compilar antes) | `pnpm --dir server exec node --test tests/<archivo>.test.mjs` |
| Determinismo base | `pnpm --dir server exec node --test tests/fight-determinism.test.mjs` |
| Tests cliente unitarios | `pnpm --dir client exec node --experimental-transform-types --test tests/<archivo>.test.mjs` |
| Lint focalizado | `pnpm --dir core\|server\|client exec eslint src/<archivo> --fix` |
| Suite completa | `pnpm test` |

> **Regla crítica**: `core` y `server` usan imports relativos con `.js`. `client` omite extensiones. No ejecutar `pnpm core:export`.
