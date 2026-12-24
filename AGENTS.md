# LaBrute / Elbruto Pantheon

- Consult [engineering docs](docs/engineering/README.md) only when relevant; source/configs take precedence.
- Follow nearby patterns and workspace lint rules; preserve unrelated changes.
- Write readable code: expanded objects, braced branches, blank lines between logical steps, and comments explaining intent/invariants. Run ESLint with `--fix`, then check edited files before finishing.
- Core/server relative imports use `.js`; client imports omit extensions. Do NOT run `pnpm core:export` (emits extensionless exports); edit `core/src/index.ts` manually.
- Edit `server/prisma/schema.prisma`; root `prisma/` is generated. Preserve persisted numeric IDs.
- Root `pnpm compile` excludes client; check it separately (`pnpm --filter @labrute/client run compile`). Compile before server fight tests.
- Run focused checks; verify animation changes in-browser. Report verification limits.
- Update relevant docs when changing lasting conventions or workflows.

## Pantheon (Elbruto 2.0)

- **Autoridad 100% en servidor**: combate, críticos, cooldowns, forja, economía, timestamps y recompensas se calculan y validan únicamente en servidor.
- **Aislamiento en `/pantheon`**: toda lógica nueva vive en `core/src/pantheon/`, `server/src/pantheon/` y `client/src/pantheon/`, conectada al motor base mediante hooks mínimos (`pantheon?.enabled`) sin romper los hashes deterministas base.
- **Libro contable inmutable (`CurrencyTransaction`)**: todo movimiento de Oro y Diamantes requiere asiento inmutable dentro de `prisma.$transaction` + `lock.User`.
- **Skills bajo demanda**: cargar SOLO la Skill relevante de `.agent/skills/` según la tarea:
  - [labrute-repo-map.md](.agent/skills/labrute-repo-map.md) — mapa real de carpetas, rutas y comandos.
  - [pantheon-combat.md](.agent/skills/pantheon-combat.md) — reglas de Combate 2.0, mascotas, Dioses y VFX.
  - [pantheon-economy.md](.agent/skills/pantheon-economy.md) — rarezas, forja, AFK, ledger, tienda y mercado.
  - [pantheon-supervisor.md](.agent/skills/pantheon-supervisor.md) — checklist estricto de auditoría `git diff`.
  - [local-content-factory.md](.agent/skills/local-content-factory.md) — generación de JSONs con `qwen3-coder:30b` local.
- **Flujo obligatorio por tarea**: ejecutar `pnpm compile` + check client + ESLint en archivos tocados + tests focalizados y hacer `git commit` atómico tras cada ítem completado de [TASKS.md](TASKS.md).
