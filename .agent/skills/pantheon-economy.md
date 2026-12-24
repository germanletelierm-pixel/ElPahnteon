# Skill: Pantheon Economy

Reglas de economía, equipo, forja y monetización segura (Fases 3–6).

> **Aviso de licencia**: `Zenoo/labrute` base usa **PolyForm Noncommercial 1.0.0** (código) y **CC BY-NC-SA 4.0** (assets), que prohíben uso comercial. Antes de activar cobros reales en Fase 5 se requiere licencia comercial del autor o reemplazo de assets/motor afectado.

## Invariantes contables (obligatorios)
- **Libro contable inmutable (`CurrencyTransaction`)**: todo movimiento de Oro o Diamantes (ingreso, gasto, compra, venta, recompensa, devolución) crea un asiento append-only dentro de `prisma.$transaction`.
- **Bloqueo transaccional**: bloquear siempre filas `User` con `lock.User` / `lock.Users` (en orden de ID) antes de leer/modificar saldos para evitar carreras y doble gasto.
- **Autoridad 100% en servidor**: el cliente nunca envía precios, tasas de éxito, timestamps ni montos finales.
- **Sin duplicación**: usar claves de idempotencia únicas en webhooks, entregas de cofres y compras de mercado.

## Sistemas económicos
1. **5 rarezas de color** para armas y armaduras visibles por capas:
   - `Opaco` (Común)
   - `Verde` (Poco común)
   - `Azul` (Raro)
   - `Rojo` (Épico)
   - `Dorado` (Legendario)
2. **Forja `+1` a `+10`**:
   - Curva de riesgo progresiva validada y tirada exclusivamente en servidor.
   - **Pergaminos Protectores**: consumidos atómicamente para evitar degradación/destrucción en fallos.
3. **Trabajo AFK por timestamp UTC**:
   - El servidor guarda `startedAt` y `durationMs`; al reclamar valida `nowUtc >= endsAt` y evita reclamos repetidos dentro de una transacción.
4. **Tienda de Diamantes**:
   - Checkouts alojados en proveedor externo (cero datos de tarjeta en nuestro backend).
   - Webhooks verificados con firma HMAC e idempotencia por `eventId`.
   - Catálogo: mascotas/skins con micro-bonos acotados, cofres ruleta (probabilidades declaradas y tiradas en servidor), bendiciones 24h, slots extra, presets y finishers.
5. **Mercado entre jugadores (Fase 6)**:
   - Listados con depósito en custodia (`escrow`).
   - Compra atómica: bloqueo de comprador y vendedor (`lock.Users`), verificación de saldo y estado `active`, transferencia de ítem y registro de asientos en `CurrencyTransaction` (precio + comisión).
