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

### Completar `F0-4` (Base de datos PostgreSQL local)
El servicio `postgresql-x64-18` ya está corriendo en **`localhost:3306`**, pero requiere la contraseña real de `postgres`:
1. Edita `server/.env` (ignorado por Git) y reemplaza `CHANGE_ME_LOCAL_PASSWORD` en `DATABASE_URL`.
2. Crea las bases de datos `labrute` y `etwin` si no existen:
   ```powershell
   & "C:\Program Files\PostgreSQL\18\bin\psql.exe" -h localhost -p 3306 -U postgres -c "CREATE DATABASE labrute;"
   & "C:\Program Files\PostgreSQL\18\bin\psql.exe" -h localhost -p 3306 -U postgres -c "CREATE DATABASE etwin;"
   ```
3. Sincroniza esquema y datos de desarrollo:
   ```powershell
   pnpm db:sync:dev
   pnpm db:seed:dev
   pnpm eternaltwin db sync
   ```
4. Inicia los servicios de desarrollo:
   ```powershell
   pnpm dev
   ```
   > Si prefieres usar Docker Desktop, instálalo/inícialo y apunta `DATABASE_URL` en `server/.env` al puerto del contenedor.

### Nota de licencias (`README.md`)
El repositorio base `Zenoo/labrute` usa **PolyForm Noncommercial 1.0.0** (código) y **CC BY-NC-SA 4.0** (assets), que prohíben el uso comercial. Tenerlo presente antes de activar pagos reales en la **Fase 5**.
