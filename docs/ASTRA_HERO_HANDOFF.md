# Informe de Arquitectura y Handoff para Astra 6.3 — Migración Visual de Héroes ("Paper-Doll" Raster 2D `512x640`)

> **Rama base de partida:** `feat/pantheon-modular-heroes` (head `8fa88e41`)  
> **Checkpoint estable previo al sprint de héroes:** `feat/fase-4-2-auras-spritesheets` (`73c1fcd0`)  
> **Objetivo:** Conservar al 100% la capa de datos, BD, API, DTOs, editor y reglas de combate de los 22 atributos (`CH-1`..`CH-7`), reemplazando únicamente la capa visual SVG escrita a mano por un motor de sprites raster PNG/WebP por capas (`base` teñible + `ink` `#3E2211` separada) de `512x640`, reutilizable tanto en React UI como en el rig articulado de PixiJS v8.

---

## 1. Inventario real: Qué CONSERVAR vs. Qué REEMPLAZAR

### A. CONSERVAR 100% SIN ROMPER (Datos, BD, API, DTOs, UI de Edición y Reglas)

No tocar estos archivos (el contrato funcional de 22 atributos + `showHelmet` + 4 slots de equipo ya está validado con pruebas unitarias, integración PostgreSQL y navegador):

- **`core/`**
  - `core/src/pantheon/heroAppearance.ts` — Esquema de 22 atributos + `showHelmet: boolean`, paletas de 3 tonos (`HERO_SKIN_PALETTES`, `HERO_HAIR_PALETTES`, `HERO_OUTFIT_PALETTES`, `HERO_TATTOO_HEX`, `HERO_EYE_HEX`), `validateHeroAppearance`, `randomizeHeroAppearance`, `deriveDefaultHeroAppearance` (permite que `ZeusDios1000`, `GermixDios1000`, `AresFuria1000` y los 1200 bots carguen sin migración destructiva), `resolveBruteHeroAppearance` y `extractHeroEquippedVisuals`.
  - `core/src/pantheon/index.ts`, `core/src/pantheon/ranked.ts`, `core/src/pantheon/stats.ts`, `core/src/types.ts` (`BruteForRender`, `Fighter.pantheonHero?: PantheonHeroCombatMeta`).
- **`server/` y `prisma/`**
  - `server/prisma/schema.prisma` (`Brute.heroAppearance Json?`), `server/prisma/migrations/20261227120000_pantheon_hero_appearance/migration.sql` y cliente generado en `prisma/` (**no se necesita nueva migración**).
  - `server/src/pantheon/appearance.ts` (`PUT /api/pantheon/brute/:name/appearance`), `server/src/pantheon/routes.ts`.
  - `server/src/pantheon/equipment.ts` (`toEquipmentStatInputs` preservando `slot`, `templateKey`, `forgeLevel`), `server/src/pantheon/gods.ts` (`toCombatGodProfile`).
  - `server/src/pantheon/ranked.ts`, `server/src/pantheon/titan.ts`, `server/src/pantheon/trainingDummy.ts`.
  - `server/src/controllers/Brutes.ts`, `server/src/controllers/Clans.ts`, `server/src/controllers/Users.ts`, `server/src/utils/brute/getOpponents.ts`.
  - `server/src/utils/fight/generateFight.ts`, `server/src/utils/fight/getFighters.ts` (solo adjunta `fighter.pantheonHero` cuando `pantheon?.enabled === true`).
- **`client/` (lógica, labels, i18n, vistas, modales y VFX de auras)**
  - `client/src/utils/Server.ts` (`Server.Pantheon.updateAppearance`).
  - `client/src/pantheon/hero/heroLabels.ts`, `client/src/i18n/locales/{es,en}/common.json`.
  - `client/src/pantheon/PantheonHeroCustomizeDialog.tsx`, `client/src/pantheon/PantheonEquipmentPanel.tsx` (toggle persistido `"Mostrar Yelmo"`), `client/src/pantheon/PantheonWeaponsTab.tsx`, `client/src/pantheon/PantheonAltarDialog.tsx`.
  - `client/src/views/CellView.tsx`, `client/src/views/HomeView.tsx` (layout 2 columnas + borrador en `sessionStorage`), `client/src/views/ResetVisualsView.tsx`, `client/src/views/UnlockColorView.tsx` (ambas conservan `legacySprite`).
  - `client/src/pantheon/auraSprites.ts`, `client/src/pantheon/CellAuraPreview.tsx`, `client/src/pantheon/divineVfx.ts`.
  - `client/src/components/Brute/Body/BruteRender.tsx`, `client/src/components/Brute/BruteBodyAndStats.tsx`, `client/src/pantheon/PantheonAurasTab.tsx`, `client/src/pantheon/ArenaOpponentCard.tsx`, `client/src/utils/fight/setupFight.ts`, `client/src/utils/fight/utils/findFighter.ts`, `client/src/views/DojoView.tsx` (ya consumen los contratos públicos de abajo).

### B. ELIMINAR / REEMPLAZAR (Capa SVG hand-coded)

Estos 6 archivos concentran el dibujo vectorial manual que debe sustituirse por el motor Paper-Doll raster PNG/WebP:

- `client/src/pantheon/hero/bodyParts.ts`
- `client/src/pantheon/hero/faceParts.ts`
- `client/src/pantheon/hero/hairParts.ts`
- `client/src/pantheon/hero/outfitParts.ts`
- `client/src/pantheon/hero/equipmentOverlays.ts`
- `client/src/pantheon/hero/heroSvgBuilder.ts`

### C. ADAPTAR INTERNAMENTE (Manteniendo su firma pública exacta)

- `client/src/pantheon/hero/heroMetrics.ts`: Escalar el lienzo lógico del arte de `200x260` a **`512x640`** (`HERO_CENTER_X = 256`, `HERO_FOOT_ANCHOR_Y = 580`) y recalibrar `getHeroRigPivots()` a coordenadas `512x640`.
- `client/src/pantheon/hero/PantheonHeroSvg.tsx`: Conservar el nombre y props `PantheonHeroSvgProps` (`appearance`, `brute`, `equippedVisuals`, `looking`, `showGroundShadow`, `crop: 'full' | 'head' | 'bust'`, `label`, `sx`) aunque internamente renderice el compositor raster (`<img>` desde URL cacheada o `<canvas>`).
- `client/src/pantheon/hero/PantheonHeroPixiRig.ts` y `client/src/pantheon/hero/heroRigAnimations.ts`: Sustituir `rasterizeSvgToTexture()` por composición de capas raster (`base` teñida + `ink` fija) recortada por extremidad, manteniendo intacta la interfaz compatible con `FighterHolder` y el caché ref-counted (`getHeroLimbTextureCacheSize()`).
- `client/src/utils/fight/utils/createBustImage.ts`: Generar el `HTMLImageElement` de `crop: 'bust'` (`width = PORTRAIT_WIDTH * PORTRAIT_SCALE`, `height = BUST_HEIGHT`) desde el compositor raster en lugar de `buildHeroStandaloneSvg`.

---

## 2. Contratos exactos de integración (Medidas, Anclas, Auras y PixiJS v8)

### A. Versión real de PixiJS en el proyecto

- **`pixi.js`: `^8.19.0`** y **`pixi-filters`: `^6.1.5`** (ver `client/package.json`).
- **Prohibido usar APIs eliminadas de Pixi v7.** Utilizar siempre sintaxis v8:
  - `new Graphics().ellipse(...).fill({ color, alpha })` / `.stroke({ color, width })`
  - `Texture.from({ resource, scaleMode: 'linear' })`
  - `container.label` (no `container.name`)
  - `ticker.elapsedMS`
  - `container.destroy({ children: true })`

### B. Contrato React UI (`<PantheonHeroSvg />`)

- **`crop` y `aspectRatio`:**
  - `'full'` -> `'512 / 640'` (`0.8`, compatible con el anterior `'200 / 260'` = `0.769`). `overflow: 'visible'`.
  - `'head'` -> `'1 / 1'` (usado en las 10 mini-previews `62x62` de la pestaña `Cabello` en `PantheonHeroEditor.tsx`). `overflow: 'hidden'`, **sin renderizar torso/falda inferior**.
  - `'bust'` -> `'144 / 128'` (`overflow: 'hidden'`).
- **Alineación exacta con las 7 auras animadas (`BruteBodyAndStats.tsx`, `PantheonAurasTab.tsx`, `CellAuraPreview.tsx`, `auraSprites.ts`):**
  - En `BruteBodyAndStats.tsx` y `PantheonAurasTab.tsx`, el pedestal oscuro tiene `pb: '32px'`, elipse de suelo en `bottom: 36px`, `CellAuraPreview` en `zIndex: 1` (`FOOT_BASELINE_PX = 50`, `AURA_BASE_HEIGHT_PCT = 84`) y el héroe en `zIndex: 2` con `width: 148px`.
  - Para que los pies apoyen exactamente en el centro del anillo de las 7 auras (`zeus`, `ares`, `gaia`, `apollo`, `hades`, `athena`, `poseidon`), en el lienzo **`512x640`**:
    - **Centro horizontal exacto:** `x = 256` (`50%`).
    - **Línea de planta de los pies:** `y = 580` (`580 / 640 = 90.625%`, equivalente al anterior `236 / 260 = 90.77%`).
- **`ArenaOpponentCard.tsx`:**
  - 6 rivales simultáneos en `ArenaView.tsx`.
  - Slot del personaje: `position: 'absolute', right: 8, bottom: 4, width: 96, height: 126`, con `<PantheonHeroSvg brute={opponent} looking="left" showGroundShadow={false} />`.
  - La pose base mira a la derecha (`looking="right"`); `looking="left"` hace espejo horizontal.

### C. Contrato PixiJS en Combate (`PantheonHeroPixiRig.ts` ↔ `Fight.ts`, `setupFight.ts`, `divineVfx.ts`, `FierceBruteEffect.ts`, `FightReversal.ts`, `DojoView.tsx`)

- **Dimensiones lógicas inmutables (NO cambiar a `512`/`640`):**
  - `readonly baseWidth = 50` (`FIGHTER_WIDTH.brute`)
  - `readonly baseHeight = 80` (`FIGHTER_HEIGHT.brute`)
  - Motivo: `getHitDistance.ts`, `knockBack.ts`, `updateShadow.ts` y `divineVfx.ts` (`animSprite.y = -0.02 * baseHeight`, `targetHeight = baseHeight * spriteSpec.fightScale`, anillos de parálisis en `-baseHeight * 0.45`, Égida de Atenea en `-baseHeight * 0.48`) calculan posiciones a partir de `50` y `80`.
- **Ancla `(0, 0)` y regla crítica de `container.scale`:**
  - `this.container` tiene origen `(0, 0)` en la planta de los pies en el suelo.
  - `this.container.scale.set(teamSign * scale, scale)` donde `teamSign = fighter.team === 'L' ? 1 : -1` y `scale = resolvePetDisplayScale(fighter)` (`1` para brutos).
  - **Regla inviolable:** `attachShiningDivineAura` agrega el aura como hijo de `fighter.animation.container` (`addChildAt(aura, 0)`) y `FierceBruteEffect.ts` lee `holder.container.scale.x === 1 ? 0 : 1` tras `app.renderer.generateTexture(holder.container)`. **JAMÁS reduzcas el arte `512x640` escalando `this.container`.** Mantén `this.container.scale` en `(±1, 1)` y aplica la reducción (`RIG_BASE_SCALE = (FIGHTER_HEIGHT.brute * 1.2) / spanPx`) únicamente en el contenedor hijo `this.rigRoot`.
- **Interfaz pública obligatoria (`AnimationFighter['animation']`):**
  - Campos: `type`, `name`, `skills`, `idleAnimation`, `animation`, `seekPose: { animation, visible, airborne, hypnotised }`, `baseWidth`, `baseHeight`, `container`, `shadow` (hijo en `(0, 0)` animado por `updateShadow.ts`), `svgs: Sprite[]`, `speed: SpeedRef`, `loaded`, `ready`, `events`, `onceEvents`, `animationSpeed` (**soporta valores negativos para rewind/mimic**), `baseAnimationSpeed`, `shield`, `weapon`.
  - Métodos: `setColors()`, `setAnimation(anim, frame, seeking)`, `capturePlaybackFrame()`, `renderPlaybackFrame()`, `on()`, `once()`, `waitForEvent()`, `play()`, `pause()`, `setAirborn()`, `advanceByMs()`, `destroy()`.
  - Exportación adicional testeada: `getHeroLimbTextureCacheSize(): number`.
- **Eventos de animación exactos exigidos por `Fight.ts` y `DojoView.tsx`:**
  - Loops sin evento obligatorio: `idle`, `monk`, `run`, `trapped`, `grab`, `grabbed`.
  - Entrada: `arrive` → **`arrive:start`** (frame 0) y **`arrive:end`**.
  - Ataques cuerpo a cuerpo (`fist`, `slash`, `estoc`, `whip`, `attack`) → **`${anim}:hit`** y **`${anim}:end`**.
  - Lanzamientos: `prepare-throw` → **`prepare-throw:end`**, `throw` → **`throw:end`**, `launch` → **`launch:end`**.
  - Defensa/daño: `block` → **`block:end`**, `evade` → **`evade:end`**, `hit`, `hit-0`, `hit-1`, `hit-2` → **`${anim}:end`**.
  - Ítems/habilidades: `equip` → **`equip:end`**, `trash` → **`trash:trashed`** y **`trash:end`**, `drink` → **`drink:end`**, `eat` → **`eat:end`**, `steal` → **`steal:end`**, `stolen` → **`stolen:end`**, `strengthen` → **`strengthen:end`**.
  - Victoria / Rewind: `win` → **`win:start`** (frame 0, **debe emitirse también al ir en reversa con `animationSpeed < 0`**) y **`win:hand-raised`**.
  - Muerte: `death` → **`death:drop`**.
  - Dojo (`DojoView.tsx` líneas 344–349): `train` → **`train:end`**, `train2` → **`train2:end`** *(nota: en el rig actual faltaban los marcadores `:end` en `train`/`train2`; agregarlos para que el Dojo alterne combos)*.
- **Armas en mano:** `this.spritesheets?.thrownWeapons?.textures[\`${weapon}.png\`]` montada dentro de `weaponSlot` (hijo de `frontArmPivot` en `weaponHandAnchor`). Debe ocultarse automáticamente durante `throw` (`p >= 0.35`) y `trash` (`p >= 0.5`).

---

## 3. Criterio experto sobre el motor Paper-Doll Raster (`512x640`)

**Veredicto:** Sí. Un Paper-Doll raster PNG/WebP (`base` en escala de luminancia + `ink` `#3E2211` fija) con baking a texturas por extremidad para PixiJS es la mejor ruta para lograr calidad Flash-cómic en este repo, **si se aplican estas 4 mejoras concretas**:

1. **Rampa de 2/3 tonos en vez de `multiply` puro:**
   - `multiply` simple apaga los colores claros (`porcelain`, `platinum_white`, `cream_linen`) y ensucia las sombras cálidas de piel (`ebony`, `copper`).
   - Recomendación: en el compositor offscreen 2D, mapear la luminancia de cada capa teñible (o usar dos máscaras: `base` + `shadow` con `globalCompositeOperation = 'source-in'`) directamente a `{ base, shadow, highlight }` de `core/src/pantheon/heroAppearance.ts`, y estampar encima la capa `ink` (`#3E2211` + brillos blancos de ojos/metal) sin teñir.
2. **Un solo `<img>` / `<canvas>` cacheado por componente (evitar 22 nodos `<img>` por tarjeta):**
   - `ArenaView` muestra 7 héroes simultáneos y la pestaña `Cabello` del editor muestra 11 renders simultáneos (10 mini-previews + 1 preview central).
   - Recomendación: crear un compositor offscreen con caché LRU (`Map<cacheKey, Promise<string>>` con `Blob` URL o `ImageBitmap`) indexado por `{ appearance, equippedVisuals, crop }`, recortando el canvas de salida al `crop` real (`512x640` para `full`, `220x220` para `head`, `280x250` para `bust`). Precargar los sprites activos en el editor para lograr re-render `< 4 ms` sin parpadeos.
3. **Texturas de PixiJS recortadas al bounding box de cada extremidad + origen local (CORS):**
   - Servir **todos** los PNG/WebP desde `client/public/images/heroes/...` (mismo origen) para no contaminar el canvas WebGL cuando `FierceBruteEffect.ts` ejecuta `app.renderer.generateTexture(holder.container)`.
   - Recortar las 7 texturas horneadas (`backHair`, `backArm`, `backLeg`, `torso`, `frontLeg`, `head`, `frontArm`) a su bounding box real con pequeño margen en lugar de 7 lienzos completos de `512x640` transparentes: reduce el consumo de VRAM de `~9.2 MB` por héroe a `~1.4 MB` por héroe.
   - Mantener el ref-counting `heroLimbTextureCache` actual para que `getHeroLimbTextureCacheSize()` vuelva a `0` al ejecutar `destroy()`.
4. **Reutilización inteligente para `bodyBuild`:**
   - Dibujar el set base de arte para `male` y `female` en complexión `athletic` y aplicar escala 2D sutil en el compositor para `agile` (`torso/limbs ~0.92`, cabeza `1.02`) y `colossus` (`torso/arms ~1.14`, hombros más altos), compartiendo cabezas, rostros, peinados y yelmos por ancla `neckPivot` (sin triplicar cientos de PNGs innecesariamente).

---

## 4. Trampas reales de este repositorio

1. **Windows PowerShell 5.1:** `&&` y `||` dan error de sintaxis. Encadenar siempre con `; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }`.
2. **Extensiones ESM divididas:** `core/` y `server/` exigen `.js` en imports relativos; `client/` **prohíbe** extensiones en imports relativos. **No ejecutar jamás `pnpm core:export`.**
3. **6 Hashes SHA-256 golden (`server/tests/fight-determinism.test.mjs`):** `getFighters.ts` no debe mutar `Fighter` ni consumir RNG cuando `!pantheon?.enabled`.
4. **Tests SSR de cliente con Vite (`client/tests/pantheon-hero-rig.test.mjs`):** Deben ejecutarse desde `client/` (`Set-Location client; node --experimental-test-module-mocks --test tests/pantheon-hero-rig.test.mjs`) y degradar limpiamente cuando no existen `document`/`Image` en Node (`this.loaded = true`). Nunca usar `--test-force-exit` y cerrar siempre `server?.close()` / `GLOBAL.close()`.
5. **ESLint estricto:** Prohibidos los ternarios anidados (`no-nested-ternary`), límite `<= 100` caracteres por línea, objetos multilínea expandidos, llaves `{}` obligatorias en ramas, y línea en blanco alrededor de `const` multilínea. No existe script `pnpm lint`: ejecutar `pnpm --filter @labrute/client exec eslint ...`.
6. **Caché de Vite y puertos locales:** Limpiar `client/node_modules/.vite` tras editar `@labrute/core` o assets. Levantar con `$env:VITE_PORT='3001'; pnpm dev` (`3000` está ocupado por Docker `open-webui`, y PostgreSQL 18 escucha en `localhost:3306`).
7. **Prisma `package.json`:** Aunque Astra no necesita tocar Prisma, si se ejecutara `prisma generate`, restaurar `prisma/package.json` desde `prisma/package.reference.json`.

---

## 5. Bloque listo para añadir al Prompt Maestro de Astra 6.3

```text
CONTEXTO EXACTO DEL REPOSITORIO (leer docs/ASTRA_HERO_HANDOFF.md primero):
- Rama de partida: feat/pantheon-modular-heroes (head 8fa88e41). Crear rama nueva feat/astra-raster-heroes desde allí.
- Stack real: React 19 + MUI 5 + Vite 8 + pixi.js ^8.19.0 + pixi-filters ^6.1.5 (NO usar APIs eliminadas de Pixi v7).
- NO TOCAR: core/src/pantheon/heroAppearance.ts, server/prisma/, server/src/pantheon/*, server/src/utils/fight/getFighters.ts, client/src/pantheon/hero/heroLabels.ts, client/src/pantheon/auraSprites.ts, client/src/pantheon/CellAuraPreview.tsx, client/src/pantheon/divineVfx.ts ni los 6 hashes SHA-256 de server/tests/fight-determinism.test.mjs.
- REEMPLAZAR capa SVG hand-coded en client/src/pantheon/hero/{bodyParts,faceParts,hairParts,outfitParts,equipmentOverlays,heroSvgBuilder}.ts por assets raster PNG/WebP servidos localmente desde client/public/images/heroes/ (mismo origen para no contaminar generateTexture en FierceBruteEffect.ts).
- MANTENER firmas públicas exactas:
  1) PantheonHeroSvg / PantheonHeroSvgProps (appearance, brute, equippedVisuals, looking, showGroundShadow, crop: 'full' | 'head' | 'bust', label, sx).
  2) PantheonHeroPixiRig + getHeroLimbTextureCacheSize() con los 7 grupos articulables (backHair, backArm, backLeg, torso, frontLeg, head, frontArm) recortados a su bounding box real.
  3) createBustImage.ts (crop 'bust' -> HTMLImageElement de PORTRAIT_WIDTH * PORTRAIT_SCALE x BUST_HEIGHT).
- INVARIANTES NUMÉRICOS:
  - Lienzo lógico Paper-Doll: 512x640, HERO_CENTER_X = 256, HERO_FOOT_ANCHOR_Y = 580 (~90.625% alto) para calzar con las 7 auras en CellAuraPreview y Arena.
  - En PantheonHeroPixiRig: baseWidth = 50, baseHeight = 80 (INMUTABLES). container.scale = (±1 * scale, scale) (INMUTABLE por FierceBruteEffect y divineVfx). Escalar el arte 512x640 únicamente en this.rigRoot.
  - Emitir todos los eventos de Fight.ts y DojoView.tsx (incluyendo win:start en reversa cuando animationSpeed < 0, arrive:start/end, ${anim}:hit/end, trash:trashed/end, death:drop, y train:end/train2:end).
  - Usar rampa de 2/3 tonos alimentada por { base, shadow, highlight } de heroAppearance.ts + capa ink #3E2211 sin teñir (no multiply puro).
  - Usar caché LRU offscreen por { appearance, equippedVisuals, crop } para que Arena (7 héroes) y Cabello (11 renders) sean fluidos.

VALIDACIÓN OBLIGATORIA (PowerShell 5.1, sin && ni || ni --test-force-exit):
1. pnpm compile
2. pnpm --filter @labrute/client run compile
3. pnpm --filter @labrute/client run build
4. pnpm --filter @labrute/client exec eslint src/pantheon/hero/* src/utils/fight/utils/createBustImage.ts tests/pantheon-hero-rig.test.mjs
5. pnpm i18n:check   (debe dar 0/0/0 cliente y 0/0/0 servidor)
6. git diff --check -- ':!prisma'
7. node --experimental-test-module-mocks --test server/tests/fight-determinism.test.mjs   (6/6 hashes golden)
8. $env:OBSERVATION_TEST_DATABASE_URL='postgresql://postgres:postgres@localhost:3306/labrute_observation_test?schema=public'; node --experimental-test-module-mocks --test server/tests/hero-appearance.test.mjs
9. Set-Location client; node --experimental-test-module-mocks --test tests/pantheon-hero-rig.test.mjs
```
