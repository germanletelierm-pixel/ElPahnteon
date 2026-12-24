# Skill: Pantheon Supervisor (Auditoría de `git diff`)

Checklist obligatorio antes de cerrar cada tarea o PR en `/pantheon`.

## 1. Autoridad y seguridad
- [ ] Cero lógica crítica (RNG, críticos, daño, cooldowns, precios, probabilidades, timestamps de recompensa) calculada en `client/`.
- [ ] Inputs de API validados en runtime (tipos, rangos, ownership del bruto/ítem, límites de longitud).
- [ ] Endpoints protegidos con `auth(prisma, req)` y sin saltarse middleware CSRF/fingerprint/locks.
- [ ] Cero exploits de duplicación o condiciones de carrera: operaciones económicas/inventario usan `prisma.$transaction`, `lock.User`/`lock.Users`, idempotencia y `CurrencyTransaction`.
- [ ] Cero secretos, `.env` o credenciales incluidos en `git diff` / commits.

## 2. TypeScript, lint y convenciones
- [ ] Cero `any`, cero non-null assertions (`!`), accesos a índices protegidos (`noUncheckedIndexedAccess`).
- [ ] `core/` y `server/` usan imports relativos `.js`; `client/` omite extensiones.
- [ ] Objetos expandidos (≥2 props en líneas separadas), ramas con llaves, líneas en blanco entre bloques lógicos, comentarios explicando el *por qué*.
- [ ] ESLint ejecutado sin `--fix` en todos los archivos creados/editados de su respectivo workspace (`core`, `server`, `client`) con 0 errores.
- [ ] `core/src/index.ts` actualizado manualmente (sin ejecutar `pnpm core:export`).

## 3. Aislamiento y cero regresiones
- [ ] Lógica nueva aislada en `core/src/pantheon/`, `server/src/pantheon/` o `client/src/pantheon/`.
- [ ] Hooks al motor base mínimos y protegidos por `pantheon?.enabled` o flag explícito.
- [ ] `server/tests/fight-determinism.test.mjs` pasa con los **6 hashes SHA-256 golden sin modificar**.
- [ ] No se renumeraron valores existentes de enums persistidos (`StepType`, `SkillName`, `WeaponName`, etc.).
- [ ] Cambios visuales en cliente compatibles con modo `seeking` y `renderState()`.

## 4. Verificación y git
- [ ] Tests unitarios nuevos cubriendo la mecánica y sus casos límite (feliz, borde, error).
- [ ] `pnpm compile` y `pnpm --filter @labrute/client run compile` en verde (y `build` al cerrar fase).
- [ ] `git diff --check` sin errores de whitespace.
- [ ] Commit atómico en rama de trabajo con mensaje claro (`feat(pantheon): ...` / `chore(pantheon): ...`).
- [ ] Límites de verificación (p. ej. BD local o navegador) reportados honestamente.
