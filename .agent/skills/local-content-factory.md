# Skill: Local Content Factory (`qwen3-coder:30b`)

Protocolo para delegar **exclusivamente** la generación de JSONs estáticos de contenido a `qwen3-coder:30b` local vía Ollama (costo \$0).

> **Regla dura**: `qwen3-coder:30b` NUNCA edita lógica del motor (`core/`, `server/`, `client/`), simulador de combate, Prisma, seguridad ni endpoints.

## Entorno local configurado
- Modelo: `qwen3-coder:30b` (único modelo en Ollama)
- Endpoint: `http://127.0.0.1:11434/api/generate`
- Variables optimizadas (RTX 3060 Ti 8 GB VRAM + 32 GB DDR5):
  - `OLLAMA_FLASH_ATTENTION=1`
  - `OLLAMA_KV_CACHE_TYPE=q8_0`
  - `OLLAMA_CONTEXT_LENGTH=32768`

## Contenido permitido para delegación
- 140 nodos del árbol de los 7 Dioses (20 niveles × 7 Dioses, bonos `%` + lore corto).
- Títulos y sus textos descriptivos.
- Misiones diarias y semanales (plantillas JSON).
- Descripciones de habilidades, armas, rarezas y eventos.

## Plantilla PowerShell (salida JSON estructurada)

```powershell
$body = @{
  model  = "qwen3-coder:30b"
  format = "json"
  stream = $false
  prompt = @"
Devuelve UNICAMENTE un JSON valido con la clave "nodes" conteniendo 20 nodos para el Dios "Zeus".
Cada nodo debe tener:
- "id": string (ej. "zeus_01")
- "god": string ("zeus")
- "tier": integer (1 a 20)
- "name": string (max 40 chars, espanol)
- "description": string (max 140 chars, espanol)
- "statKey": string (damagePercent|critChancePercent|petDamagePercent|paralysisChancePercent|hpPercent)
- "bonusPercent": number (entre 0.5 y 15)
Sin texto adicional fuera del JSON.
"@
} | ConvertTo-Json -Depth 5

$res = Invoke-RestMethod -Uri "http://127.0.0.1:11434/api/generate" -Method Post -ContentType "application/json" -Body $body
$res.response | Set-Content -Encoding UTF8 "core/src/pantheon/content/gods-zeus.json"
```

## Validación obligatoria antes de commitear
1. Parsear con `ConvertFrom-Json` / `JSON.parse` sin errores.
2. Validar esquema exacto (campos requeridos, tipos, rangos de `bonusPercent`, IDs únicos, conteo exacto de 20 nodos por Dios / 140 en total).
3. Revisar que ningún valor numéricamente extremo rompa el balance.
4. Ejecutar `pnpm compile` y los tests de validación de contenido antes del commit.
