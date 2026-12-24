# DEV_NOTES — Elbruto Pantheon (Entorno Local Windows)

## Versiones verificadas
- **OS**: Windows (PowerShell 5.1)
- **Node**: `v24.13.1`
- **pnpm**: `12.29.0` (repo fija `pnpm@12.18.0` vía Corepack/packageManager)
- **Git**: `2.53.0.windows.1`
- **PostgreSQL local**: servicio `postgresql-x64-18` escuchando en **`localhost:3306`** (`C:\Program Files\PostgreSQL\18\bin\psql.exe`)
- **Docker Desktop**: no instalado / daemon inactivo
- **Ollama**: `0.40.11` con único modelo `qwen3-coder:30b` (18 GB)
  - Variables de usuario configuradas: `OLLAMA_FLASH_ATTENTION=1`, `OLLAMA_KV_CACHE_TYPE=q8_0`, `OLLAMA_CONTEXT_LENGTH=32768`
- **Claude Code CLI**: `2.1.357` en `C:\Users\felipe\.local\bin\claude.exe` (en `PATH` de usuario)

## Comandos locales (ejecutar desde la raíz `Elbruto`)

### Instalación y compilación
```powershell
pnpm install
pnpm compile                                  # Compila prisma, core y server (excluye client)
pnpm --filter @labrute/client run compile     # Type-check de client (tsc noEmit)
pnpm --filter @labrute/client run build       # Bundle Vite en client/build
```

### Tests focalizados (sin necesidad de PostgreSQL)
```powershell
# Servidor (compilar antes con pnpm compile)
pnpm --dir server exec node --test tests/fight-determinism.test.mjs tests/fight-reload.test.mjs tests/fight-rewind.test.mjs tests/fight-credit.test.mjs

# Cliente
pnpm --dir client exec node --experimental-transform-types --test tests/fight-clock.test.mjs tests/fight-seek.test.mjs tests/fight-snapshot.test.mjs tests/fight-reversal.test.mjs

# Tests Pantheon (Fase 1)
pnpm --dir server exec node --test tests/pantheon-combat-core.test.mjs tests/pantheon-cooldown.test.mjs tests/pantheon-weapon-belt.test.mjs tests/pantheon-pet-reform.test.mjs tests/pantheon-training-dummy.test.mjs
```

### Lint por workspace
```powershell
pnpm --dir core exec eslint src/<archivo>.ts --fix
pnpm --dir server exec eslint src/<archivo>.ts --fix
pnpm --dir client exec eslint src/<archivo>.tsx --fix
```

### Base de datos PostgreSQL local y `pnpm dev` (configurado — `F0-4` completado)
- **PostgreSQL 18** (`postgresql-x64-18`) activo en **`localhost:3306`** (usuario/contraseña local `postgres`/`postgres`; **no** confundir con Docker MySQL en `:3307`).
- Bases creadas y sincronizadas:
  - `labrute` (318 migraciones aplicadas + `pnpm db:seed:dev` con seed `12345`: 24 brutos principales, 1200 bots de arena).
  - `etwin` (`pnpm eternaltwin db sync` completado con `eternaltwin.local.toml`).
  - `labrute_observation_test` (usada por `tests/fight-credit.test.mjs`: 4/4 pass).
- **Puertos locales**:
  - Cliente Vite: **`http://localhost:3001/`** (se usa `3001` porque Docker `open-webui` ocupa `3000`; configurable vía `VITE_PORT`).
  - API Server: `http://localhost:9000/`
  - Prisma Studio: `http://localhost:5555/`
  - Eternaltwin: **desactivado por defecto** desde `F1.5-1` (solo se levanta con `pnpm dev:etwin` y `ETERNALTWIN_ENABLED=true`; puerto `:50420`).
- **Cuenta local rápida (Autenticación nativa `F1.5-1`)**:
  - Usuario: `admin` (o correo `admin@elbruto.local`)
  - Contraseña: `admin1234`
  - También puedes registrar cuentas nuevas desde el modal **Iniciar sesión / Registrarse**.
- **Atajos de prueba (seed dev)**:
  - Bruto inicial: `http://localhost:3001/DevRank11/cell`
  - Replay seed: `http://localhost:3001/fight/4f64d3e6-792a-4d61-9d81-d739a936b288`
- **Re-ejecutar tests de integración de BD**:
  ```powershell
  $env:OBSERVATION_TEST_DATABASE_URL = "postgresql://postgres:postgres@localhost:3306/labrute_observation_test?schema=public&connection_limit=20"
  pnpm --dir server exec node --test tests/fight-credit.test.mjs
  ```

### Nota de licencias (`README.md`)
El repositorio base `Zenoo/labrute` usa **PolyForm Noncommercial 1.0.0** (código) y **CC BY-NC-SA 4.0** (assets), que prohíben el uso comercial. Tenerlo presente antes de activar pagos reales en la **Fase 5**.
