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
- [x] **F1-6**: Limpieza Prisma y persistencia Fase 1 (`Brute.weaponBelt`, `Brute.lastFightAt`, modelo `BrutePet`, migración y exposición en `CalculatedBrute` y respuestas del bruto).
- [x] **F1-7**: Cableado backend en Arena (cinturón y niveles de mascotas desde PostgreSQL), cooldown 5s atómico en PostgreSQL con `nextFightAvailableAt`, XP pasiva de mascotas en `saveFight` y endpoint `PUT /api/pantheon/brute/:name/weapon-belt` + tests de integración.
- [x] **F1-8**: Corrección de los 4 bugs visuales en Canvas 2D (PixiJS): `Fight.end` sin zombis post-mortem, `critShake.ts` con `baseY = 0` y reset seguro, `petVisuals.ts` sin espejo horizontal + altura de `panther` + ocultado en muerte y `StepType.Eat` + tests.
- [x] **F1-9**: UI combates ilimitados en `CellMain.tsx` y `ArenaView.tsx`, cuenta regresiva de cooldown 5s en `VersusView.tsx` / post-combate sincronizada con `nextFightAvailableAt` / `409`, y selector de velocidad `x1 / x2 / x3` en `Main.tsx`.
- [x] **F1-10**: UI en la Celda del dueño: botón/diálogo **Cinturón Táctico (X/12)** ordenado (`#1..#12`) conectado a `PUT /api/pantheon/brute/:name/weapon-belt`, numeración en `CellWeapons.tsx` y `Nv. X/50` + barra XP + tier visual (`15/30/45`) en `CellPets.tsx` y `PetTooltip.tsx`.
- [x] **F1-11**: UI jugable del **Muñeco de Entrenamiento** en la Celda del dueño con `FightComponent`, telemetría y botón **Entrenar de nuevo** con cooldown 5s + verificación integral de cierre de Fase 1 y `pnpm dev` en `http://localhost:3001/`.

## Fase 1.5 — Identidad Propia, Auth Nativa y Limpieza UI (`feat/fase-1-5-identidad-y-limpieza`)
- [x] **F1.5-1**: Autenticación nativa propia (`scrypt` + salt + `timingSafeEqual`), campos `username`/`email`/`passwordHash` en `User`, endpoints `/api/pantheon/auth/{register,login,logout}`, modal **Iniciar sesión / Registrarse** en cliente y desactivación de `[ETWIN]` por defecto.
- [x] **F1.5-2**: Limpieza de publicidades antiguas (*MyHordes*, *DinoRPG*, etc.), sección `...OR NOT TO BE`, pie de página *EternalTwin / Motion Twin*, cartel naranja Beta/Discord, marca **El Bruto: Panteón** y componente reutilizable `AdSlot.tsx`.
- [x] **F1.5-3**: Limpieza de tooltips de habilidades/armas/mascotas (ocultar `Odds` y fórmulas internas de RNG) y corrección de traducciones defectuosas en español (`Esqueleto de plomo`, `Daño recibido`, `counterAttack`, `hypnosis`, `backup`, `saboteur`, `regeneration`, etc.).
- [x] **F1.5-4**: Auditoría completa de las 55 habilidades base en `SKILLS_AUDIT.md`, verificación integral (`pnpm compile`, `client compile`, `client build`, ESLint, tests servidor + cliente) y `pnpm dev` limpio en `http://localhost:3001/`.

## Fase 1.6 — UX, Idioma ES, Ajustes, Diseño Alto Contraste y Subida de Nivel 2.0 (`feat/fase-1-6-ux-diseno-levelup`)
- [x] **F1.6-1**: Español (`es`) por defecto, traducciones Pantheon completas, menú de Ajustes completo (idioma con etiquetas, música, SFX independiente, pantalla completa, velocidad x1/x2/x3) con botón de engranaje y navegación rápida **Inicio / Crear Bruto** + acceso a tus brutos.
- [x] **F1.6-2**: Limpieza y rediseño de alto contraste en `WeaponTooltip.tsx` (sin `Draw Chance`, `Reach` ni corchetes `[x/y/z]`; muestra sprite, etiquetas simples, daño/velocidad únicos y bonos reales legibles). **Sin tocar `SkillTooltip.tsx`**.
- [x] **F1.6-3**: Rediseño gráfico de alto contraste (pergamino `#F6E7C1` / madera `#5C3A21`) en `WeaponBeltDialog.tsx` (2 columnas con sprites reales, drag-and-drop y slots punteados), badges `#1..#12` compactos en esquina de `CellWeapons.tsx` y `TrainingDummyDialog.tsx`.
- [x] **F1.6-4**: Barra post-combate **Volver a la Arena** (con cuenta regresiva en vivo de 5s) e **Ir a mi Celda** debajo del canvas en combates del dueño.
- [x] **F1.6-5**: Reforma de Subida de Nivel: `User.diamonds`, libro contable inmutable `CurrencyTransaction`, modelo persistente `LevelUpOffer` (anti-F5), 3 opciones distintas sin armas repetidas (cero `weaponUpgrade`), reroll con Oro (máx. 2/nivel) y Diamantes (máx. 10/nivel) y nueva UI de 3 cartas en `LevelUpView.tsx`.
- [x] **F1.6-6**: Tests unitarios y de integración en BD (`pantheon-levelup.test.mjs`), verificación integral (`pnpm compile`, `client compile`, `client build`, ESLint, `i18n:check`, todos los tests de servidor y cliente) y reinicio limpio de `pnpm dev` en `http://localhost:3001/`.

## Fase 2 — Pulido Visual/ES + Panteón de los 7 Dioses y Nivel 1000 (`feat/fase-2-panteon-dioses`)
- [x] **F2-0**: Selector rápido `ES | EN` en topbar + sincronización de idioma (y usuarios locales `labrute` a `'es'`), quitar pirámide/rectángulo legacy en `CellMain.tsx`, botones 3D `Cinturón Táctico` y `Muñeco de Entrenamiento` en Celda y rediseño altar/stats en `LevelUpView.tsx`.
- [x] **F2-1**: Nivel máximo 1000 + curva de XP segura para 32-bit `Int` + 7 habilidades normales nuevas (`lightningReflexes`, `bloodlust`, `ironWill`, `venomBlade`, `stoneSkin`, `packLeader`, `executioner`) en Prisma, `core`, simulador (`pantheon.enabled`), SVGs y ES/EN.
- [x] **F2-2**: Catálogo de los 7 Dioses (140 nodos en `%`, sinergia mascotas, hitos Azul Nv.7 / Rojo Nv.14 / Dorado Nv.20, 7 Supremas) en `core/src/pantheon/gods.ts` + migración Prisma (`GodName`, `BruteGodProgress`, campos `Brute`).
- [x] **F2-3**: API autoritativa del Panteón (`GET /gods`, `POST /gods/select`, `POST /gods/upgrade`, `POST /gods/supreme`), bloqueo secuencial `20/20`, Estado de Dios Nv.1000, regla de 14 días (*Dios Caído*) y ritual de recuperación (`5` victorias en Arena).
- [x] **F2-4**: Integración en simulador de combate (`pantheon?.enabled`): bonos `%` a bruto y mascotas, rayos de Zeus con parálisis 1 turno, veneno Hades/`venomBlade`, sangrado/furia Ares, escudo Atenea, regen Apolo, Gaia, Poseidón, Suprema y Armadura Divina Brillante.
- [x] **F2-5**: VFX procedurales 2D en Canvas PixiJS (`client/src/pantheon/divineVfx.ts`): rayos zigzag + badge parálisis, partículas veneno/sangrado/escudo/regen/marea y aura dorada de Armadura Divina (combate y Celda), seguros en `seeking`/rewind.
- [x] **F2-6**: UI del Altar de los 7 Dioses (`PantheonAltarDialog.tsx`), Bandeja Divina en la Celda (`CellDivineSkillsTray.tsx`), cliente HTTP y brutos de prueba Nv.60 (`PanteonLv60`) y Nv.1000 (`ZeusDios1000`) en seed y BD local.
- [x] **F2-7**: Suite completa `server/tests/pantheon-gods.test.mjs`, verificación integral (`pnpm compile`, `client compile`, `client build`, ESLint, `i18n:check`, todos los tests sin `--test-force-exit`), preservación de 6 hashes golden y reinicio de `pnpm dev` en `http://localhost:3001/`.
- [x] **F2-8**: Extraer e integrar los 8 retratos circulares PNG reales del Panteón (`center_warrior.png` + 7 Dioses) con fondo transparente y sin cinta de texto en `client/public/images/pantheon/`.
- [x] **F2-9**: Corregir mascotas pasivas en niveles altos (escala de `tempo`/`initiative` anclada al dueño bajo `pantheon?.enabled`) + test Nivel 1000 + separar ranuras de mascotas en `CellPets.tsx` para evitar solapamiento del Oso.
- [x] **F2-10**: Corregir siluetas negras (`getRandomBody`/`getRandomColors`), recalcular stats realistas Nv.60/Nv.1000 coherentes con `getBruteHP` en `world.ts` y BD local, y actualizar cartel obsoleto de `AdSlot` en la Celda.
- [x] **F2-11**: Implementar 7 auras divinas animadas por Dios en PixiJS (`client/src/pantheon/divineVfx.ts`) y redibujar los 28 SVGs de las 7 habilidades nuevas al estilo clásico de *El Bruto*.
- [x] **F2-12**: Agrandar barra superior (`60px`), buscador oscuro, pastillas Oro/Diamantes, botón de usuario acero-azul y `Drawer` de Ajustes (`370px`) en `Main.tsx` y `BruteSearch.tsx`.
- [x] **F2-13**: Implementar grafo radial con bifurcaciones (Rama A vs Rama B, 20 nodos por Dios, hitos `7/14/20`, 7 Supremas) en `core/src/pantheon/gods.ts`, migración Prisma `unlockedNodeIds`, `POST .../gods/upgrade { nodeId }`, topes duros `55%/55%/65%` e inmunidad de 2 turnos a parálisis.
- [x] **F2-14**: Construir Hub unificado de 4 pestañas (`Celda | Panteón | Armas | Mascotas`), mapa radial interactivo con Zoom/Pan, pestaña `Armas` con 5 rarezas y Cinturón Táctico, limpieza de `CellWeapons.tsx`, `WeaponTooltip.tsx` minimalista y `CellDivineSkillsTray.tsx` con medallas compactas.
- [x] **F2-15**: Suite final de tests, compilación, ESLint, `i18n:check`, limpieza de caché Vite, reinicio limpio de `pnpm dev` en puerto `3001` y verificación en navegador.

## Fase 3 — Estética Clásica, Fondos, Competitivo Ranked, Misiones, Titán Semanal y Trabajo AFK

- [x] **F3-0**: Botón artesanal `BrutePlaqueButton.tsx` estilo `ARENA`, limpieza de elementos redundantes (`Tier 45 (x1.45)`, encabezado de tablón de armas, grilla de 21 cuadrados divinos) y corrección de barras de estadísticas vacías en nivel alto.
- [x] **F3-1**: Capa de fondos intercambiables `CellBackdropLayer.tsx`, persistencia Prisma (`activeCellTheme`, `unlockedCellThemes`), catálogo de 5 temas y desbloqueo atómico con Diamantes.
- [x] **F3-2**: Competitivo Ranked 1v1 (Bronce a Dios), ELO autoritativo, 12 títulos con stats reales en simulador, endpoints y `RankedDialog.tsx`.
- [x] **F3-3**: Misiones diarias (3/día UTC) + racha de 7 días con cobro atómico (`CurrencyTransaction`), hooks en controladores reales y `MissionsStreakDialog.tsx`.
- [x] **F3-4**: Titán Semanal (jefe de comunidad, `BigInt` HP, máx. 3 intentos/día, hitos con cobro atómico) + eventos rotativos de fin de semana (`WeekendEventBanner.tsx`).
- [x] **F3-5**: Trabajo AFK estilo Gladiatus (1h / 4h / 8h), unicidad activa por índice parcial en PostgreSQL, cobro/cancelación autoritativos y `AfkWorkDialog.tsx`.
- [x] **F3-6**: Integración ordenada en columna derecha (`CellColosseumActivities.tsx`), endpoint resumen `colosseum-summary`, 3 suites de integración PostgreSQL y verificación final en navegador.

## Fase 3.5: Medallones Oficiales, Límite 2 Dioses, 7 Auras Divinas y Mascotas Reales (`feat/fase-3-5-dioses-auras-mascotas`)
- [x] **F3.5-1**: Extraer e integrar los 7 medallones oficiales PNG `512x512` con transparencia flood-fill exterior (sin máscara circular) y quitar `borderRadius: '50%'`/`overflow: 'hidden'` en retratos del árbol radial.
- [x] **F3.5-2**: Límite estricto de máximo 2 Dioses por Bruto (`core` + `server` HTTP 400 + `world.ts` + BD local `labrute`) y rediseño visual total del árbol radial (gemas sin números/letras, caminos encendidos, 14 sellos SVG únicos Nv. 7/14/20 y tooltips pergamino).
- [x] **F3.5-3**: Catálogo oficial de 7 Auras Divinas (`core/src/pantheon/auras.ts`), migración Prisma `equippedAura`, y rework exacto de poderes divinos (Zeus, Ares, Poseidón, Hades, Atenea `"El escudo absorbe el 60% de daño."`, Apolo Rayo Solar +5% cura, Gaia +10%/+15% curaciones y Raíces Primordiales).
- [x] **F3.5-4**: Auditoría matemática de bonos y estadísticas en simulador (`getFighters.ts`, `getDamage.ts`, `divineCombat.ts`, `titleCombat.ts`, `fightMethods.ts`), eventos de replay dedicados y suite `server/tests/pantheon-divine-audit.test.mjs`.
- [x] **F3.5-5**: VFX 2D en PixiJS: 7 auras distintas según `equippedAura`, escudo visual Égida de Atenea y 5 animaciones 2D de ataques divinos (Zeus rayo/contragolpe, Poseidón ola multi-objetivo, Apolo pilar solar, Hades fuego infernal, Gaia raíces espinosas).
- [x] **F3.5-6**: Marco con pedestal de arena/templo oscuro para el avatar en la Celda (`BruteBodyAndStats.tsx` + `CellAuraPreview.tsx`), endpoint `PUT /api/pantheon/brute/:name/aura` y nueva pestaña `Auras` en el Hub (`PantheonAurasTab.tsx`).
- [x] **F3.5-7**: Rediseño completo de la pestaña `Mascotas`: nombres genéricos (`Perro`, `Pantera`, `Oso` / `Dog`, `Panther`, `Bear`), eliminar `Escala visual: Nv. 45 (1.45x)`, sprites SVG reales en pedestal, panel de 5 stats reales calculadas y sección Bestiario.
- [x] **F3.5-8**: Verificación integral (`compile`, `client compile`, `client build`, ESLint estricto, `i18n:check`, tests completos sin `--test-force-exit`), limpieza de caché Vite, reinicio de `pnpm dev` en puerto `3001` y comprobación real en navegador.

## Fase 4 — Pulido Integral, Assets Oficiales, Mascotas 20★, Rarezas y Forja +10 (`feat/fase-4-pulido-forja-y-equipo`)
- [x] **F4-0**: Extraer e integrar los 13 assets PNG oficiales: 7 escudos Ranked (`client/public/images/ranks/`), 3 biomas de mascotas (`client/public/images/pets/`) y 3 escenarios de mazmorras (`client/public/images/dungeons/`).
- [x] **F4-1**: Fix crítico de stats del Aura de Gaia / Panteón en vivo en Celda (`core/src/pantheon/stats.ts`, `getCalculatedBrute`, `getFighters.ts` sin doble aplicación) + separación matemática estricta `Armadura` (solo físico) vs. `Resistencia al Daño` (universal) + `server/tests/pantheon-stats-integrity.test.mjs`.
- [x] **F4-2**: Equipamiento showcase completo Nv. 1000 (12–16 armas, 12/12 cinturón, 18–25 habilidades, 3 mascotas, 2 Dioses 20/20), 6 nuevos rivales Nv. 1000 en `world.ts` y BD local, Arena devolviendo hasta 6 rivales variados y endpoint/botón autoritativo `POST /api/pantheon/brute/:name/gods/reset`.
- [x] **F4-3**: Limpiar `CellDivineSkillsTray.tsx` (quitar rayo y caja redundante de Estado de Dios), limpiar `PetTooltip.tsx` (sin datos internos crudos) e implementar ascensión de mascotas `1★..20★` (`BrutePet.stars`, level-up `"Ascender Mascota (+1 ★)"` y escalado del Oso).
- [x] **F4-4**: Encabezado Ranked heroico con escudos PNG reales (`CellSocials.tsx`, `RankedDialog.tsx`, `ArenaView.tsx`), placa rústica de madera para nivel/título en `CellMain.tsx` y rediseño de `PantheonPetsTab.tsx` con biomas naturales, `★ X/20` y 5 tarjetas de stats.
- [x] **F4-5**: Rediseñar encuadre cuerpo completo (cero corte de cabeza) y mejorar visualmente las 7 Auras en `PantheonAurasTab.tsx`, `BruteBodyAndStats.tsx`, `CellAuraPreview.tsx` y `client/src/pantheon/divineVfx.ts`.
- [x] **F4-6**: Escala oficial de 5 rarezas (`normal` Verde, `rare` Azul, `epic` Morado, `legendary` Amarillo, `mythic` Rojo), modelo Prisma `BruteWeaponItem`, Forja `+1` a `+10` (`CurrencyTransaction` + protección con Diamantes), escalado en combate, UI de Yunque en `PantheonWeaponsTab.tsx` y `WeaponTooltip.tsx`.
- [x] **F4-7**: Base de Equipamiento (`armor`, `amulet`, `ring`) y Materiales de Crafteo (`BruteEquipmentItem`, `UserCraftingMaterial`, `core/src/pantheon/equipment.ts`, `server/src/pantheon/equipment.ts`), integración en stats/combate y sección compacta de 3 slots en `PantheonWeaponsTab.tsx`.
- [x] **F4-8**: Suites completas (`pantheon-stats-integrity`, `pantheon-stars-respec`, `pantheon-forging-equipment`, `fight-determinism` 6/6 golden, todos `pantheon-*.test.mjs` y cliente), builds, ESLint `0/0`, `i18n:check` `0/0/0`, caché Vite limpia, `pnpm dev` en puerto `3001` y verificación en navegador con 0 errores de consola.

## Fase 4.1 — Pulido Panteón, Rebalanceo Ares/Gaia/Apolo, Auras Saiyajin, Mascotas y Habilidades Nv. 1–3

- [x] **F4.1-1**: Geometría del Árbol del Panteón sin superposición (`a8`/`b8`/`c19`/`m20` separados de los 7 medallones exteriores incluso en Zeus) y fluidez con actualización optimista + salto intuitivo al 2.º Dios.
- [x] **F4.1-2**: Rebalanceo exacto de Dioses y Auras: Aura de Ares (`+10% Daño`, `+7% Agilidad`, `+2% Esquiva`, `+3% Curación por daño recibido`), nodos de Ares (`+5% Agilidad` y `+5% Esquiva` exactos al `20/20`), nodos de Gaia (≥3 pelotitas con `+1% Curaciones`), y Rayo de Luz Solar de Apolo (`+2%` daño adicional).
- [x] **F4.1-3**: Overhaul visual de las 7 Auras estilo manto de Ki / Super Saiyajin 2D cartoon en `CellAuraPreview.tsx` y `divineVfx.ts` (Ares fuego rojo intenso, Zeus rayos SSJ2, Gaia verde vital, Apolo halo solar conservado + manto dorado, Hades pentagrama en el suelo + llamas violeta/negras, Poseidón vórtice cian, Atenea manto dorado-turquesa + hexágono Égida) sin alterar sprites ni cortar cabezas.
- [x] **F4.1-4**: HUD de combate limpio en `Fight.ts` (sin íconos de habilidades mezclados con las armas) y generador/seed realista Nivel 1000 (`17–21` armas, cinturón `12/12`, `34–40` habilidades reales) en `world.ts` y BD local `labrute`.
- [x] **F4.1-5**: Mascotas con proporciones reales por especie en biomas (`bear: 114`, `panther: 82`, `dog*: 76`) y Ascensión directa de Estrellas (`1★ → 20★`) con Oro en servidor (`POST /api/pantheon/brute/:name/pets/:pet/ascend`, `CurrencyTransaction`) y UI en `PantheonPetsTab.tsx`.
- [x] **F4.1-6**: Niveles reales de habilidades (`BruteSkillProgress` `Nv. 1..3`), mejoras por Oro en Celda (`POST /api/pantheon/brute/:name/skills/:skill/upgrade` + `SkillUpgradeDialog.tsx`) y subida de nivel, `SkillTooltip.tsx` 100% limpio sin corchetes `[x/y/z]` ni datos de backend.
- [x] **F4.1-7**: Suites de integración PostgreSQL (`pantheon-skill-levels`, `pantheon-stars-respec`, `pantheon-stats-integrity`), builds, ESLint `0/0`, `i18n:check` `0/0/0`, `fight-determinism` `6/6` golden, caché Vite limpia, `pnpm dev` en puerto `3001` y verificación en navegador con 0 errores de consola.

## Fase 4.2 — Spritesheets Oficiales de 6 Auras, Restauración de Apolo y Reset de Habilidades

- [x] **F4.2-1**: Extraer e integrar los 6 spritesheets animados `.webp` con canal alpha (`zeus_aura.webp`, `ares_aura.webp`, `gaia_aura.webp`, `hades_aura.webp`, `atenea_aura.webp`, `poseidon_aura.webp`, `216×308 × 18`, `<= 4096px`) en `client/public/images/auras/` + manifiesto `client/src/pantheon/auraSprites.ts`, inspección visual limpia sin recuadro negro.
- [x] **F4.2-2**: Restaurar el halo solar limpio de Apolo previo a `F4.1-3` y reproducir las 6 auras `.webp` a 60 FPS en `CellAuraPreview.tsx` (Celda, Arena y pestaña `Auras`) alineadas exactamente bajo los pies del Bruto real.
- [x] **F4.2-3**: Integrar `PIXI.AnimatedSprite` con caché de texturas en `divineVfx.ts` (pausa, `x1/x2/x3`, `seek`/`rewind`, liberación en `unmount`) + restaurar halo solar limpio de Apolo en PixiJS.
- [x] **F4.2-4**: Sistema autoritativo y permanente para resetear niveles de habilidades (`POST /api/pantheon/brute/:name/skills/reset`, individual o global, gratis en dev / Oro configurable en prod con `CurrencyTransaction`) + UI artesanal en `CellSkills.tsx` y `SkillUpgradeDialog.tsx`.
- [x] **F4.2-5**: Tests de manifiesto/limpieza VFX y de reset individual/global de habilidades, builds, ESLint `0/0`, `i18n:check` `0/0/0`, `fight-determinism` `6/6`, caché Vite limpia, `pnpm dev` en `3001` y verificación en navegador vivo con 0 errores de consola.

## Fase 4.2 — Pulido Visual, UX y Rebalanceo (`VP-1` a `VP-6`)

- [x] **VP-1**: Procesar e integrar auras animadas `apolo_aura.webp` y `poseidon_aura.webp` en `auraSprites.ts`, `CellAuraPreview.tsx` y `divineVfx.ts`, y escalar todas las auras `+25%` con mayor aire superior manteniendo ancla exacta en los pies.
- [x] **VP-2**: Unificar banner superior (`rank_banner_wood.png`, `recruit_clan_plaque.png` sin hueco crema ni solapamiento del referido) y agregar selector de skins de paneles (`classic_wood` y `olympus_marble`) persistido en `User.activePanelSkin` y aplicado a Celda y Arena.
- [x] **VP-3**: Escala oficial de 5 rarezas con candados de nivel / Estado de Dios (inventario libre, equipar bloqueado en servidor y UI) y armas Míticas con 0 penalizaciones + bonos pasivos (`epic` `1×+1%`, `legendary` `1×+2%`, `mythic` `2×+3%`).
- [x] **VP-4**: Ampliar `EquipmentSlot` a 4 ranuras (`armor`, `helmet`, `amulet`, `ring`) con migración Prisma limpia, plantillas/backfill de yelmos y cableado end-to-end en Hub, perfil y combate.
- [x] **VP-5**: Rebalancear mascotas (`1★–20★`) con escalado aditivo/acotado vs. Estado de Dios (`Perro 20–25% PV / ~1.15x vel`, `Pantera 30–35% PV / ~1.25x vel`, `Oso 55–65% PV / ~0.75x vel`) y reforzar Bendición de Ascensión Divina (`+40% PV`, `+35% Fue/Agi/Vel`, `+25%` potencia en ataques divinos).
- [x] **VP-6**: Actualizar/crear tests de `VP-1`..`VP-5`, ejecutar suite completa (`compile`, `build`, ESLint `0/0`, `i18n:check` `0/0/0`, `git diff --check`, `fight-determinism` `6/6`, servidor/cliente), limpiar caché Vite, reiniciar `pnpm dev` en `3001` y verificar `/` y `/ZeusDios1000/cell` con 0 errores de consola.

## Fase 4.2 — Corrección Visual, Layout Sin Colisiones y Acabado Artesanal (`VF-1` a `VF-5`)

- [x] **VF-1**: Re-extraer `poseidon_aura.webp` con padding transparente lateral/vertical y feather suave (0 líneas verticales cortadas), verificar `apolo_aura.webp`, y calibrar `footAnchorY`, `centerOffsetX`, `uiScale` y `fightScale` para las 7 auras en `auraSprites.ts`, `CellAuraPreview.tsx` y `divineVfx.ts`.
- [x] **VF-2**: Crear `<BruteProfileHeader />` artesanal compartido en CSS Grid (`gap: 12px`, misma altura exacta) con escudo Ranked, identidad del bruto, botón `Temas`, 3 tarjetas en una sola fila (`Clasificación / Victorias / Actividad`) y tarjeta derecha `Recluta un Alumno / Clan`, integrado en `CellView.tsx` y `ArenaView.tsx`.
- [x] **VF-3**: Eliminar colisiones en la Celda ampliando escenario a `1150px` en `Main.tsx` y reestructurando `CellView.tsx`, `CellMain.tsx`, `BruteBodyAndStats.tsx` y `CellStats.tsx` con CSS Grid estricto (`minmax(0, 1fr)` + `290px`) y barras proporcionales.
- [x] **VF-4**: Eliminar fondos crema de `bear.webp` y `referee.webp`, extraer fondos escénicos reales para `classic_wood` y `olympus_marble`, y reconstruir `ArenaView.tsx` en CSS Grid estricto de 3 columnas (`320px`, `minmax(0, 1fr)`, `212px`) con pergamino enrollado y nicho de mascota sin cajas crema.
- [x] **VF-5**: Ejecutar compilación, build, ESLint `0/0`, `i18n:check` `0/0/0`, `git diff --check`, `fight-determinism` `6/6`, suites servidor/cliente, limpiar caché Vite, reiniciar `pnpm dev` en `3001` y verificar en navegador real en `1366x768` y `1920x1080` con 0 errores de consola ni HTTP 4xx/5xx.
- [x] **VF-1-POSEIDON**: Re-generar `poseidon_aura.webp` (`252×340 × 16 = 4032px`) con máscara orgánica curva 2D (0 paredes verticales rectas) y padding transparente en los 4 lados, subir línea base de pies en UI (`46px`) para mostrar el anillo rúnico completo con `12–16px` de margen inferior y verificar en Auras, Celda, Arena y combate PixiJS.

## Fase 4.2 — Ajuste Visual Quirúrgico de Arena y Auras (`VF-6.1` a `VF-6.5`)

- [x] **VF-6.1**: Fiel cabecera arquitectónica de la Arena (`olympus_marble` y `classic_wood`) con friso repetible sin estirar, listón heráldico `ARENA` centrado en SVG y placa derecha `Arena ilimitada (5s de enfriamiento)` en la misma línea horizontal (`ArenaHeaderCornice.tsx` + `ArenaView.tsx`).
- [x] **VF-6.2**: Marcos ornamentados de las 6 tarjetas de rivales (greca dorada + esquineros azul-oro en `olympus_marble`, madera tallada + esquineros metálicos en `classic_wood`) con escudo Ranked PNG en esquina superior derecha (`ArenaOpponentCard.tsx`), conservando intactos corazón de PV, barras de stats y sprites.
- [x] **VF-6.3**: Centrado exacto del Bruto en las 7 auras (compensación horizontal y vertical por eje real de pies/cuerpo de `BruteRender`, calibración de `centerOffsetX`/`footAnchorY` en `auraSprites.ts` y alineación en combate PixiJS `divineVfx.ts`).
- [x] **VF-6.4**: Reducir velocidad de animación de Hades y Atenea (`fps: 6.5`, ciclo `~2.77s`) en `auraSprites.ts` para movimiento majestuoso en Celda, Auras, Arena y combate PixiJS.
- [x] **VF-6.5**: Actualizar tests en `pantheon-divine-vfx.test.mjs`, correr builds, ESLint `0/0`, `i18n:check` `0/0/0`, `git diff --check`, `fight-determinism` `6/6`, reiniciar `pnpm dev` con caché limpia y verificar en vivo (`1366x768` y `1920x1080`) con 0 errores de consola ni HTTP 4xx/5xx.

## Fase 4.2 — Correcciones de Interfaz, Balance Sin Penalizaciones y Tooltips Limpios (`VF-7.1` a `VF-7.6`)

- [x] **VF-7.1**: Ajustar altura, padding y encuadre del sprite en las 6 tarjetas de rivales (`ArenaOpponentCard.tsx`) para mostrar rostros, cabellos y cuerpos completos sin recortes ni colisión con el escudo Ranked, y dar holgura al texto `puntos de vida` en la columna izquierda de `ArenaView.tsx`.
- [x] **VF-7.2**: Redistribuir los 20 nodos de las 7 ramas en `core/src/pantheon/gods.ts` y ampliar el lienzo radial en `PantheonRadialTreeTab.tsx` para lograr separación clara (`>= 1.6x–2.0x` diámetro) entre todas las pelotitas vecinas conservando el margen respecto a los medallones exteriores.
- [x] **VF-7.3**: Suprimir todas las penalizaciones negativas de habilidades bajo modo Pantheon (`getPantheonPositiveSkillModifiers` en `core/src/pantheon/skillLevels.ts`, `applySkillModifiers`, `calculatedBrute`, `server/src/pantheon/skills.ts`, `getFighters`, `getDamage` y `SkillTooltip`), preservando intactos los 6 hashes SHA-256 golden legacy.
- [x] **VF-7.4**: Quitar los cuadros de ícono roto en `SkillTooltip.tsx` y `WeaponTooltip.tsx` y corregir la duplicación de bonos pasivos / `Sin penalizaciones negativas` en `WeaponTooltip.tsx`.
- [x] **VF-7.5**: Eliminar la fórmula cruda `readableHPFormula` del tooltip de Vida (y auditar tooltips de Fuerza/Agilidad/Velocidad), reemplazándola por `Resumen de Puntos de Vida` amigable basado en `computeBruteHpBreakdown`.
- [x] **VF-7.6**: Agregar/actualizar tests de `VF-7.1`..`VF-7.5`, correr builds, ESLint `0/0`, `i18n:check` `0/0/0`, `git diff --check`, `fight-determinism` `6/6`, suites servidor/cliente, limpiar caché Vite, reiniciar `pnpm dev` en `3001` y verificar en navegador real (`1366x768` y `1920x1080`) con 0 errores de consola.

## Fase CH — Sistema Modular de Personajes Originales "El Panteón" (`feat/pantheon-modular-heroes`)

- [x] **CH-1**: Esquema de 22 atributos + `showHelmet` en `core/src/pantheon/heroAppearance.ts`, migración Prisma `Brute.heroAppearance Json?`, validación en `Brutes.create`, endpoint autoritativo `PUT /api/pantheon/brute/:name/appearance` y exposición en DTOs de Celda, Arena, Versus y Combate (solo bajo `pantheon?.enabled`).
- [x] **CH-2**: Motor visual modular ilustrado en `client/src/pantheon/hero/` (`heroMetrics.ts`, `bodyParts.ts`, `faceParts.ts`, `hairParts.ts`, `outfitParts.ts`, `equipmentOverlays.ts`, `PantheonHeroSvg.tsx`) fiel a la lámina oficial con trazo `#3E2211`, cel-shading 2 tonos y 11 capas Z-order exactas (`x = 100`, `footAnchorY = 236`).
- [x] **CH-3**: Integración visual evolutiva de los 4 slots equipables (`armor`, `helmet`, `amulet`, `ring`) por rareza (`normal` a `mythic`) + interruptor persistente `"Mostrar Yelmo"` (`showHelmet`) en `PantheonEquipmentPanel.tsx`.
- [x] **CH-4**: Nueva pantalla de creación y personalización **"EL PANTEÓN"** (CSS Grid 2 columnas, 5 pestañas cubriendo los 22 atributos, miniaturas de peinados, `Aleatorio`) en `HomeView.tsx` y modal `"Personalizar Héroe"` en la Celda, traducido en ES y EN (`0/0/0`).
- [x] **CH-5**: Reemplazo limpio de renders legacy por `<PantheonHeroSvg />` en Celda, Arena (`ArenaOpponentCard.tsx`), pestaña `Auras` y vistas React, recalibrando `auraSprites.ts` y `CellAuraPreview.tsx` para centrado matemático exacto con las 7 auras (y fallback interno `legacySprite`).
- [x] **CH-6**: Rig articulado 2D `PantheonHeroPixiRig.ts` a 60 FPS en combate PixiJS (`Fight.ts`, `setupFight.ts`, `createBustImage.ts`, `divineVfx.ts`) con texturas cacheadas por extremidad, pivotes anatómicos, velocidad `x1/x2/x3`, pausa, `seek`/`rewind` y limpieza sin fugas.
- [x] **CH-7**: Suites automatizadas (`server/tests/hero-appearance.test.mjs`, `client/tests/pantheon-hero-rig.test.mjs`), builds, ESLint `0/0`, `i18n:check` `0/0/0`, `git diff --check`, `fight-determinism` `6/6`, caché Vite limpia, `pnpm dev` en `3001` y verificación visual real (`1366x768` y `1920x1080`) con 0 errores de consola.
