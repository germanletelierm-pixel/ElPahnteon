# Skill: Pantheon Combat 2.0

Reglas de diseño e invariantes del combate mejorado. Todo cambio se aísla en `/pantheon` y se activa con `pantheon?.enabled` para no romper el simulador base (`fight-determinism.test.mjs`).

## Fase 1 — Combate 2.0 y Calidad de Vida
1. **Combates ilimitados + cooldown 5s (servidor autoritativo)**:
   - Se elimina el bloqueo diario `FIGHTS_PER_DAY` cuando `PANTHEON_UNLIMITED_FIGHTS !== 'false'`.
   - El servidor aplica un cooldown estricto de `5000 ms` por `bruteId` (`server/src/pantheon/fightCooldown.ts`), devolviendo `LimitError` si no ha transcurrido.
2. **Velocidades de combate `x1 / x2 / x3`**:
   - Catálogo compartido `PANTHEON_FIGHT_SPEEDS = [1, 2, 3]` en `core/src/pantheon/combat.ts`.
   - El servidor valida `isValidFightSpeed` en `changeFightSpeed` y `updateSettings`.
   - El cliente cicla `x1 -> x2 -> x3 -> x1` y persiste en `localStorage` + perfil de usuario.
3. **Muñeco de entrenamiento (Training Dummy)**:
   - Endpoint `POST /api/pantheon/training-dummy`.
   - Simula un combate completo contra un muñeco determinista sin XP, oro, créditos ni escrituras en BD.
   - Devuelve replay + resumen autoritativo `{ totalDamage, hits, crits, maxHit, turns }`.
4. **Cinturón táctico de máx. 12 armas en orden**:
   - Solo se equipan hasta `12` armas únicas que el bruto posea realmente (validado en servidor).
   - Se extraen en orden estricto según `weaponBeltOrder` cuando `pantheon?.enabled`.
5. **Reforma total de mascotas**:
   - **Barra de vida visible** sobre cada mascota en el canvas, sincronizada con `updateHp`, `renderState()` y modo `seeking`.
   - **Victoria post-mortem**: si el bruto principal cae pero una o más mascotas de su equipo siguen vivas (`hp > 0 && !eaten`), el combate continúa; si eliminan al equipo rival, gana el equipo del dueño caído.
   - **Niveles 1–50**: escalado lineal server-side de stats (`1 + (level - 1) * 0.02` sobre HP, fuerza, agilidad, velocidad y daño base).
   - **Escala visual por hitos**: `<15 => 1.0`, `15–29 => 1.15`, `30–44 => 1.30`, `45–50 => 1.45`.
   - **Límites por modo**: `1v1: 3`, `2v2: 2`, `4v4: 1`, `15v15: 0` (si el límite es 0 se restaura el `hpMalus` de mascotas).
6. **Críticos con Screen Shake**:
   - Cuando `step.c === 1` y no se está en `seeking`, el cliente dispara `shakeStage(app, speed, 6, 180)`.

## Fase 2 — Panteón de 7 Dioses y Progresión Suprema
- **7 habilidades normales nuevas** (append-only en enums; preservar IDs numéricos existentes).
- **Desbloqueo en nivel 50**: acceso al Panteón de 7 Dioses.
- **Árbol de 20 niveles por Dios (140 nodos en total)**: bonos porcentuales (`%`), sinergia con mascotas y estados especiales.
- **VFX 2D por código (PixiJS)**: rayos con parálisis de 1 turno, auras divinas y efectos de estado controlados por `FightClock.transient()`.
- **Nivel máximo 1000 — Estado de Dios**:
  - Permite equipar 1 de 7 habilidades supremas.
  - **Regla de 14 días (Dios Caído)**: si un bruto en Estado de Dios no registra actividad competitiva durante 14 días (timestamp UTC en servidor), pierde temporalmente el estado hasta recuperarlo.

## Invariantes técnicos
- Todo RNG, crítico, orden de armas, escalado de mascotas y resolución post-mortem ocurre únicamente en servidor.
- Los pasos nuevos deben ser `seek`-seguros y restaurables por `fightSnapshot.ts`.
