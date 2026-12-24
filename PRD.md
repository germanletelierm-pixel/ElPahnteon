# PRD — Elbruto Pantheon (Plan Maestro de 7 Fases)

## Visión
Evolucionar el motor base de **LaBrute** (`Zenoo/labrute` v2.104.9) hacia **Elbruto Pantheon**, un juego competitivo y de progresión profunda con servidor 100% autoritativo, economía inmutable, combate táctico mejorado y contenido PvE/PvP escalable.

## Principios arquitectónicos
1. **Autoridad 100% en servidor**: combate, críticos, cooldowns, forja, economía, timestamps y recompensas viven únicamente en servidor.
2. **Aislamiento en `/pantheon`**: toda nueva mecánica se desarrolla en `core/src/pantheon/`, `server/src/pantheon/` y `client/src/pantheon/` con hooks mínimos al motor base.
3. **Cero regresiones**: el simulador base conserva sus 6 hashes SHA-256 golden en `server/tests/fight-determinism.test.mjs`.
4. **Libro contable inmutable (`CurrencyTransaction`)**: todo movimiento de Oro y Diamantes se registra con asientos append-only dentro de transacciones PostgreSQL con bloqueo de filas.
5. **Fábrica local de contenido (\$0)**: `qwen3-coder:30b` en Ollama genera únicamente JSONs estáticos validados (nodos, títulos, misiones, textos).

---

## Plan oficial de 7 Fases

### Fase 0 — Despegue y entorno local funcionando
- Instalación de dependencias con `pnpm`.
- Configuración de `server/.env` y documentación de comandos locales (`DEV_NOTES.md`).
- Base de datos PostgreSQL local conectada y migrada (`pnpm db:sync:dev`, `pnpm db:seed:dev`).
- Compilación completa (`core`, `server`, `client`) y ejecución de tests base de combate sin errores.

### Fase 1 — Combate 2.0 y Calidad de Vida
- Combates ilimitados en arena con cooldown autoritativo de **5 segundos** en servidor.
- Selector de velocidad de combate **x1 / x2 / x3** (persistido y validado en servidor).
- **Muñeco de entrenamiento** (simulación sin XP, oro ni créditos, con resumen de daño/críticos).
- **Cinturón táctico de máx. 12 armas** en orden estricto definido por el jugador.
- **Reforma total de mascotas**:
  - Barra de vida visible sobre cada mascota en canvas.
  - Victoria post-mortem si las mascotas rematan al rival tras caer el dueño.
  - Niveles **1–50** con escalado de stats.
  - Hitos de escala visual en niveles **15 / 30 / 45**.
  - Límites por modo: `1v1: 3`, `2v2: 2`, `4v4: 1`, `15v15: 0`.
- Golpes críticos con **screen shake** en PixiJS.

### Fase 2 — Panteón de 7 Dioses
- Desbloqueo del Panteón al alcanzar **nivel 50**.
- Árboles de **20 niveles en `%`** para cada uno de los 7 Dioses (140 nodos JSON) con sinergia hacia mascotas.
- **7 habilidades normales nuevas** (append-only en enums).
- VFX 2D por código en PixiJS (rayos con parálisis de 1 turno, estados visuales y auras).
- **Nivel máximo 1000 — Estado de Dios**: 1 de 7 habilidades supremas + regla de **14 días Dios Caído**.

### Fase 3 — Competitivo y Retención
- Ranked 1v1 con ligas de **Bronce a Dios**.
- Títulos con bonos de stats.
- Misiones diarias y racha de **7 días**.
- Titán Semanal y eventos de fin de semana.
- **Trabajo AFK** validado por timestamp UTC en servidor.

### Fase 4 — Equipo 5 Colores, Armaduras por Capas y Forja +10
- 5 rarezas de color: **Opaco / Verde / Azul / Rojo / Dorado**.
- Armaduras visibles por capas sobre el render del bruto.
- **Forja `+1` a `+10`** con curva de riesgo y Pergaminos Protectores (RNG server-side + ledger inmutable).

### Fase 5 — Tienda de Diamantes y Despliegue Beta Web
- Tienda de Diamantes: mascotas/skins con micro-bonos, cofres ruleta, bendiciones 24h, slots extra, presets y finishers.
- Checkouts alojados y webhooks de pago firmados e idempotentes.
- Despliegue Beta Web.
- **Requisito legal previo a cobros reales**: `Zenoo/labrute` base está bajo `PolyForm Noncommercial 1.0.0` y `CC BY-NC-SA 4.0`. Resolver licencia comercial o reemplazo de assets/código afectado antes de habilitar monetización real.

### Fase 6 — Mercado y Multijugador en Vivo
- Mercado entre jugadores con custodia y transacciones atómicas + `CurrencyTransaction`.
- Modos **Dúo 2v2** y **Escuadra 4v4** por invitación con **WebSockets**.

### Fase 7 — Mazmorras PvE y Guerra de Clanes 15v15
- Mazmorras PvE (Solo / Co-op / Mercenarios).
- Piedras de botín y sistema de Crafteo.
- **Guerra de Clanes 15v15** con cámara Zoom/Pan.
