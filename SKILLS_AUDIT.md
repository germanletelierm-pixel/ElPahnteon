# SKILLS_AUDIT — Auditoría de las 55 Habilidades Base

Auditoría generada desde la fuente de verdad real del simulador:
- Definiciones, tiers y modificadores: [skills.ts](file:///c:/Users/felipe/Desktop/Proyectos/Elbruto/core/src/brute/skills.ts)
- Aplicación de stats base: [applySkillModifiers.ts](file:///c:/Users/felipe/Desktop/Proyectos/Elbruto/core/src/brute/applySkillModifiers.ts)
- Combate y condiciones especiales: [getFighters.ts](file:///c:/Users/felipe/Desktop/Proyectos/Elbruto/server/src/utils/fight/getFighters.ts), [getFighterStat.ts](file:///c:/Users/felipe/Desktop/Proyectos/Elbruto/server/src/utils/fight/getFighterStat.ts), [getDamage.ts](file:///c:/Users/felipe/Desktop/Proyectos/Elbruto/server/src/utils/fight/getDamage.ts), [fightMethods.ts](file:///c:/Users/felipe/Desktop/Proyectos/Elbruto/server/src/utils/fight/fightMethods.ts), [applySpy.ts](file:///c:/Users/felipe/Desktop/Proyectos/Elbruto/server/src/utils/fight/applySpy.ts), [fightRewind.ts](file:///c:/Users/felipe/Desktop/Proyectos/Elbruto/server/src/utils/fight/fightRewind.ts)
- Límite diario clásico: [getMaxFightsPerDay.ts](file:///c:/Users/felipe/Desktop/Proyectos/Elbruto/core/src/brute/getMaxFightsPerDay.ts)
- Nombres EN/ES: [en/common.json](file:///c:/Users/felipe/Desktop/Proyectos/Elbruto/client/src/i18n/locales/en/common.json) y [es/common.json](file:///c:/Users/felipe/Desktop/Proyectos/Elbruto/client/src/i18n/locales/es/common.json)

> **Distribución total**: 55 habilidades (`7 booster`, `23 passive`, `18 super`, `7 talent`).
>
> Nota sobre **Iniciativa**: en `getFighters.ts`, `fighter.initiative -= flat / 100`. Por eso un valor negativo (`-200`) **retrasa** el primer turno en `+2.0`, y un valor positivo (`+200`) lo **adelanta** en `-2.0`.

## Resumen Rápido: Habilidades con Penalizaciones o Trade-offs

| ID interno | Nombre ES | Penalización / Contra real en el simulador |
| :--- | :--- | :--- |
| `immortality` | Inmortalidad | `-25%` Fuerza, `-25%` Agilidad y `-25%` Velocidad en los 3 tiers. |
| `reconnaissance` | Reconocimiento | `-200` iniciativa (`+2.0` retraso del primer turno). |
| `deity` | Deidad | `-100%` Agilidad, `-100%` Velocidad, `-100%` Destreza, `-100%` Esquiva y `-200` iniciativa (`+2.0` retraso). |
| `shield` | Escudo | `-25%` Daño infligido en los 3 tiers. |
| `armor` | Armadura | `-15%` Velocidad en los 3 tiers. |
| `leadSkeleton` | Esqueleto de plomo | `-15%` Esquiva en los 3 tiers (reduce daño recibido contundente, no aplica a armas lanzadas). |
| `monk` | Monje | `-200` iniciativa (`+2.0` retraso) y `-100%` Hit speed (penalización severa de velocidad de golpe). |
| `fastMetabolism` | Metabolismo rápido | **`-50% / -65% / -80%` Hit speed** y **`-5% / -10% / -15%` Probabilidad de crítico**; además se corta al recibir daño. |
| `hammer` | Rompecuellos | Si el bruto tiene arma equipada, solo se activa con `20%` de prob. y su efecto consume/pierde condiciones de arma (`martialArts` no suma en piledriver). |
| `regeneration` | Vendaje | Su efecto principal (`+2` combates diarios) **no aporta valor en Arena Ilimitada Pantheon**; solo otorga `0% / +2% / +5%` armadura en T2/T3. |
| `spy` | Espía | Intercambia armas propias por las del rival (puede regalar una arma buena si el rival no tiene sharp protegidas por `weaponsMaster`). |

---

## Tabla Completa (55 Habilidades)

| # | ID interno | Nombre EN | Nombre ES | Categoría | Efecto Real en Simulador (Tier 1 / Tier 2 / Tier 3) | Penalizaciones / Contras | Usos / Recargable | Notas / Revisión Fase 2 |
| :-: | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| 1 | `herculeanStrength` | Herculean Strength | Fuerza de Hércules | `booster` | `+3/+5/+7` Fuerza plana y `+50%/+60%/+70%` Fuerza | Ninguna | Pasiva / No | Conservar (base sólida). |
| 2 | `felineAgility` | Feline Agility | Agilidad felina | `booster` | `+3/+5/+7` Agilidad plana y `+50%/+60%/+70%` Agilidad | Ninguna | Pasiva / No | Conservar. |
| 3 | `lightningBolt` | Lightning Bolt | Golpe del rayo | `booster` | `+3/+5/+7` Velocidad plana y `+50%/+60%/+70%` Velocidad | Ninguna | Pasiva / No | Conservar (revisar nombre ES para no confundir con rayos del Dios Zeus/Tormenta en Fase 2). |
| 4 | `vitality` | Vitality | Vitalidad | `booster` | `+18/+30/+42` PV planos y `+50%/+60%/+70%` PV | Ninguna | Pasiva / No | Conservar. |
| 5 | `immortality` | Immortality | Inmortalidad | `booster` | `+250%/+300%/+350%` PV | **`-25%` Fuerza, Agilidad y Velocidad** | Pasiva / No | Revisar si mantener penalización o suavizarla en nivel alto. |
| 6 | `reconnaissance` | Reconnaissance | Reconocimiento | `booster` | `+5/+10/+15` Vel. plana, `+150%/+200%/+250%` Vel., `+50%/+60%/+70%` Daño crítico | **`-200` iniciativa** (`+2.0` retraso inicial) | Pasiva / No | Interesante para builds de asesino/crítico. |
| 7 | `deity` | Deity | Deidad | `booster` | `+50%` Tamaño, `+100%/+125%/+150%` PV y Fuerza, `+40%/+50%/+60%` Reversal | **`-100%` AGI/SPD/Destreza/Esquiva, `-200` iniciativa** | Pasiva / No | Muy polarizante (coloso lento); evaluar nombre para no confundir con Estado de Dios (Nv. 1000). |
| 8 | `weaponsMaster` | Weapons Master | Maestro de Armas | `passive` | `+50%/+75%/+100%` Daño con armas afiladas (`sharp`) y protege armas `sharp` contra `spy` | No aplica a armas lanzadas | Pasiva / No | Conservar (sinergia con cinturón táctico). |
| 9 | `martialArts` | Martial Arts | Artes Marciales | `passive` | `+100%/+150%/+200%` Daño sin arma (o con `mug`) | No aplica si lanza arma ni durante `hammer` | Pasiva / No | Conservar (build desarmado). |
| 10 | `sixthSense` | Sixth Sense | 6º sentido | `passive` | `+10%/+15%/+20%` Contraataque (`counter`) | Ninguna | Pasiva / No | Conservar. |
| 11 | `hostility` | Hostility | Pugnaz | `passive` | `+30%/+35%/+40%` Reversal | Ninguna | Pasiva / No | Conservar. |
| 12 | `fistsOfFury` | Fists of Fury | Tornado de golpes | `passive` | `+20%/+30%/+40%` Combo | Ninguna | Pasiva / No | Conservar. |
| 13 | `shield` | Shield | Escudo | `passive` | `+45%/+50%/+55%` Bloqueo (y habilita escudo visual/pasivo) | **`-25%` Daño infligido** | Pasiva / No | Revisar si el `-25%` daño sigue siendo justo frente a rarezas/forja. |
| 14 | `armor` | Armor | Armadura | `passive` | `+25%/+30%/+35%` Armadura (tope global 90%) | **`-15%` Velocidad** | Pasiva / No | Conservar; considerar impacto con armaduras visibles de Fase 4. |
| 15 | `toughenedSkin` | Toughened Skin | Piel reforzada | `passive` | `+10%/+15%/+20%` Armadura | Ninguna | Pasiva / No | Conservar. |
| 16 | `untouchable` | Untouchable | Intocable | `passive` | `+30%/+40%/+50%` Esquiva | Ninguna | Pasiva / No | Conservar. |
| 17 | `sabotage` | Sabotage | Vandalismo | `passive` | `+50%/+75%/+90%` Prob. de destruir arma rival al golpear | Ninguna | Pasiva / No | Muy fuerte vs cinturón de 12 armas; vigilar balance PvP. |
| 18 | `shock` | Shock | Choque | `passive` | `+50%/+60%/+70%` Desarme | Ninguna | Pasiva / No | Conservar (contrarresta builds de arma única). |
| 19 | `bodybuilder` | Bodybuilder | Culturista | `passive` | `+40%/+50%/+60%` Hit speed y `+10%/+15%/+20%` Destreza con armas pesadas (`heavy`) | Solo aplica a armas `heavy` | Pasiva / No | Conservar. |
| 20 | `relentless` | Relentless | Implacable | `passive` | `+30%/+40%/+50%` Precisión (`accuracy`) | Ninguna | Pasiva / No | Conservar. |
| 21 | `survival` | Survival | Supervivencia | `passive` | Al estar a `1 PV`: `+20%/+30%/+40%` Bloqueo y Esquiva (y sobrevive al golpe letal una vez) | Solo activo en `1 PV` | Pasiva / No | Icónica; conservar. |
| 22 | `leadSkeleton` | Lead Skeleton | Esqueleto de plomo | `passive` | `+15%/+25%/+35%` Armadura y **`-15%/-20%/-25%` Daño recibido** de armas contundentes (`blunt`) | **`-15%` Esquiva**; la reducción contundente no aplica a lanzamientos | Pasiva / No | Tooltip ya corregido en `F1.5-3`. |
| 23 | `balletShoes` | Ballet Shoes | Bailarín | `passive` | `+10%/+15%/+20%` Esquiva (activa bandera `balletShoes`) | Ninguna | Pasiva / No | Conservar. |
| 24 | `determination` | Determination | Determinación | `passive` | Al fallar ataque, `60%/70%/80%` prob. de reintentar | Ninguna | Pasiva / No | Conservar. |
| 25 | `firstStrike` | First Strike | Sangre caliente | `passive` | `+200/+300/+400` iniciativa (`-2.0/-3.0/-4.0` adelanto del primer turno) | Ninguna | Pasiva / No | Muy valiosa en PvP. |
| 26 | `resistant` | Resistant | Resistente | `passive` | Tope de daño por golpe = `25%/20%/17%` de PV máximos | Ninguna | Pasiva / No | Clave contra builds de críticos/piledriver. |
| 27 | `counterAttack` | Counter Attack | Contra-ataque | `passive` | `+10%/+15%/+20%` Bloqueo y `90%/95%/99%` Reversal **tras bloquear** | Solo activa al bloquear | Pasiva / No | Descripción ES ya corregida en `F1.5-3`. |
| 28 | `ironHead` | Iron Head | Cabeza de acero | `passive` | `40%/50%/60%` prob. de desarmar/aturdir al recibir golpe (o bloqueo/contra según engine) | Ninguna | Pasiva / No | Conservar. |
| 29 | `thief` | Thief | Ladrón | `super` | Roba el arma en mano de un oponente no atrapado | Inútil si el rival no porta arma | `2/3/4` / Sí | Conservar. |
| 30 | `fierceBrute` | Fierce Brute | Bruto Feroz | `super` | Pasivo: `+10%/+20%/+30%` Crítico. Activo: **x2 Daño** en el turno (`+1` uso extra cada `30` STR) | Bloquea uso de `tamer`, `tragicPotion`, `treat` mientras dura | `1/2/3` (+STR/30) / Sí | Excelente sinergia con screen shake y Dioses ofensivos. |
| 31 | `tragicPotion` | Tragic Potion | Poción trágica | `super` | Cura `25%–50%` PV máx. (y limpia veneno); solo se activa si `<50%` PV (o `<30%` envenenado) | No recargable | `1/2/3` / No | Conservar. |
| 32 | `net` | Net | Red | `super` | Atrapa mascota (prioridad) u oponente (`trapped = true`), impidiendo actuar hasta liberarse | No activa si todos ya están atrapados/aturdidos | `1/2/3` / Sí | Conservar. |
| 33 | `bomb` | Bomb | Bomba | `super` | Ataque en área a oponentes | Filtrada si el luchador tiene `hypnosis` | `2/3/4` / Sí | Conservar. |
| 34 | `hammer` | Piledriver | Rompecuellos | `super` | Llave con **x4 Daño**: `(10 + STR_rival * 0.6) * [0.8..1.2] * mult` | Solo `20%` prob. si lleva arma; ignora `martialArts` | `1/2/3` / Sí | Icónica; muy fuerte contra tanques de mucha Fuerza. |
| 35 | `cryOfTheDamned` | Cry of the Damned | Grito-maldito | `super` | Espanta mascotas rivales no atrapadas | Solo útil si el rival tiene mascotas activas | `2/3/4` / Sí | Evaluar impacto tras reforma de mascotas (`3/2/1/0`). |
| 36 | `hypnosis` | Hypnosis | Hipnosis | `super` | Toma control de mascotas rivales (90% prob.) y hace que el rival centre sus ataques en el bruto (`focusOpponent`) | Inútil si el rival no tiene mascotas activas; desactiva `bomb` | `1/2/3` / Sí | Efecto ES corregido en `F1.5-3`. |
| 37 | `flashFlood` | Flash Flood | Diluvio | `super` | Lanza ráfaga rápida de armas | Requiere `≥ 3` armas en mano/inventario | `3/4/5` / Sí | Gran sinergia con cinturón de 12 armas. |
| 38 | `tamer` | Tamer | Carroñero | `super` | Come una mascota muerta (no comida) para curarse si perdió `> 20%` PV | No recargable; requiere mascota muerta | `4/5/6` / No | Conservar (curioso vs mascotas post-mortem). |
| 39 | `regeneration` | Bandage | Vendaje | `talent` | `+0%/+2%/+5%` Armadura; `+2` combates diarios en eventos/modo clásico (`getMaxFightsPerDay`) | **Sin ventaja de combates en Arena Ilimitada Pantheon**; T1 no da stats de combate | Pasiva / No | **Candidata #1 a rework en Fase 2** (ej. regeneración real de PV por turno). |
| 40 | `chef` | Chef | Chef | `talent` | Envenena con `1.5% / 2% / 2.5%` de PV máximos por turno | Ninguna | Pasiva / No | Conservar (buen soporte de daño en el tiempo). |
| 41 | `spy` | Spy | Espía | `talent` | Al inicio intercambia armas con el rival y **daña** las entregadas (`-20%/-25%/-30%` daño) | No afecta armas `sharp` de rival con `weaponsMaster`; riesgo de intercambiar arma superior | Pasiva / No | Interesante; vigilar interacción con Cinturón Táctico. |
| 42 | `saboteur` | Saboteur | Saboteador | `talent` | Sabotea 1 arma del rival al inicio (se rompe al sacarla y aplica **`-100/-150/-200` iniciativa**) | Ninguna | Pasiva / No | Texto ES corregido en `F1.5-3`. |
| 43 | `backup` | Backup | Apoyo táctico | `talent` | Invoca un bruto aliado que entra en iniciativa aleatoria y **dura `2.8 / 3.3 / 3.8`** de iniciativa | Entrada aleatoria (`0.01..5.00`) | Pasiva / No | Texto ES corregido en `F1.5-3`. |
| 44 | `hideaway` | Hideaway | Escondite | `talent` | `+25%/+30%/+35%` Bloqueo contra lanzamientos; lanza armas con rango fijo `1` y conserva armas lanzadas | Ninguna | Pasiva / No | Excelente para builds arrojadizos. |
| 45 | `monk` | Monk | Monje | `talent` | `+40%/+45%/+50%` Contraataque (`counter`) | **`-200` iniciativa (`+2.0` retraso) y `-100%` Hit speed** | Pasiva / No | Penalización altísima de velocidad; candidata a revisar balance. |
| 46 | `vampirism` | Vampirism | Vampirismo | `super` | Absorbe PV del oponente bruto; solo usable si `< 50%` PV | No recargable; requiere oponente tipo bruto | `1/2/3` / No | Conservar. |
| 47 | `chaining` | Chaining | Encadenamiento | `passive` | `+0%/+10%/+20%` Combo y despierta/rompe aturdimiento según condiciones en `fightMethods.ts` | T1 da `+0%` combo | Pasiva / No | Conservar. |
| 48 | `haste` | Haste | Prisa | `super` | Pasivo: `+5%/+10%/+15%` Crítico. Activo: acelera turno / debuff de iniciativa rival | Ninguna | `1/2/3` / Sí | Conservar. |
| 49 | `treat` | Treat | Golosina | `super` | Cura o libera a una mascota aliada herida o atrapada | No recargable; inútil sin mascotas heridas/atrapadas | `4/5/6` / No | Muy buena sinergia con mascotas nivel 1–50. |
| 50 | `repulse` | Repulse | Rechazo | `passive` | `+30%/+35%/+40%` Desvío (`deflect`) y `+5%/+10%/+15%` Crítico | Ninguna | Pasiva / No | Conservar. |
| 51 | `fastMetabolism` | Fast Metabolism | Metabolismo rápido | `passive` | `+1%/+2%/+3%` Regeneración; al bajar de `50%` PV gana 10 cargas de cura `5%` PV máx./turno y juega antes | **`-50% / -65% / -80%` Hit speed y `-5% / -10% / -15%` Crítico**; se corta al recibir otro golpe | Pasiva / No | **Candidata #2 a revisión de balance en Fase 2**: la penalización de Hit speed es extrema. |
| 52 | `mimic` | Mimic | Imitador | `super` | Copia una habilidad activa usable del oponente durante el combate | Depende del kit rival | `1/2/3` / Sí | Muy divertida; verificar lista negra cuando entren habilidades de Dioses en Fase 2. |
| 53 | `stickyHands` | Sticky hands | Manos pegajosas | `passive` | `+50%/+60%/+70%` Agarre de arma (`weaponGrip`) contra desarmes | Ninguna | Pasiva / No | Conservar. |
| 54 | `rewind` | Rewind | Retroceso | `super` | Al morir, rebobina `3/4/5` turnos restaurando estado previo vivo (una vez por combate) | No recargable; no puede copiarse con `mimic` | `1/1/1` / No | Evaluar interacción con futuras habilidades supremas de Fase 2. |
| 55 | `reload` | Reload | Recarga | `super` | Recarga todas las armas/habilidades `canReload: true` una vez agotadas | No recargable | `1/2/3` / No | Muy fuerte combinada con cinturón táctico y `flashFlood`. |
| 56 | `lightningReflexes` | Lightning Reflexes | Reflejos de Relámpago | `passive` | `+15/+22/+30` Iniciativa y `+15%/+20%/+25%` Contraataque (`counter`) | Ninguna | Pasiva / No | Añadida en Fase 2 (`F2-1`). |
| 57 | `bloodlust` | Bloodlust | Sed de Sangre | `passive` | Robo de vida: cura `12%/16%/20%` del daño infligido (bajo `pantheon.enabled`) | Ninguna | Pasiva / No | Añadida en Fase 2 (`F2-1`). |
| 58 | `ironWill` | Iron Will | Voluntad de Hierro | `passive` | Reduce daño recibido `25%/32%/40%` bajo `40%` de PV (bajo `pantheon.enabled`) | Solo activa bajo `40%` PV | Pasiva / No | Añadida en Fase 2 (`F2-1`). |
| 59 | `venomBlade` | Venom Blade | Filo Venenoso | `passive` | Golpes con arma aplican veneno `2/2/3` turnos (`4%` PV máx./turno) | Requiere arma cuerpo a cuerpo | Pasiva / No | Añadida en Fase 2 (`F2-1`). |
| 60 | `stoneSkin` | Stone Skin | Piel de Piedra | `passive` | `+15%/+20%/+25%` Armadura, `-15%` prob. crítico recibido y `-25%/-32%/-40%` daño crítico | Ninguna | Pasiva / No | Añadida en Fase 2 (`F2-1`). |
| 61 | `packLeader` | Pack Leader | Líder de Manada | `passive` | `+20%/+28%/+35%` PV y ataque a todas las mascotas activas (bajo `pantheon.enabled`) | Requiere mascotas activas | Pasiva / No | Añadida en Fase 2 (`F2-1`). |
| 62 | `executioner` | Executioner | Verdugo | `passive` | `+25%/+32%/+40%` daño extra contra enemigos con `<30%` PV (bajo `pantheon.enabled`) | Solo activa bajo `30%` PV rival | Pasiva / No | Añadida en Fase 2 (`F2-1`). |

## Recomendaciones Prioritarias antes de Fase 2
1. **Rework de `regeneration` (Vendaje)**: con Arena Ilimitada activa, su efecto principal de `+2` combates/día perdió utilidad en el modo principal. Conviene convertirla en regeneración de PV real por combate (ej. pequeño porcentaje por turno o cura post-ronda).
2. **Revisión de penalizaciones extremas**: `fastMetabolism` (`-50%/-65%/-80%` Hit speed), `monk` (`-100%` Hit speed) y `deity` (`-100%` AGI/SPD/Dexterity/Evasion) tienen contras muy duras que pueden sentirse injustas cuando se combinan con Rarezas/Forja y árboles de los 7 Dioses.
3. **Nomenclatura frente a Fase 2**: considerar renombrar visualmente `lightningBolt` (*Golpe del rayo*) y `deity` (*Deidad*) para evitar confusión con los VFX de rayos del Panteón y el *Estado de Dios* (Nv. 1000).
4. **Lista blanca/negra de `mimic` y `rewind`**: antes de añadir las 7 habilidades normales nuevas y las 7 supremas en Fase 2, asegurar que `mimic` no copie habilidades supremas divinas de nivel 1000.
