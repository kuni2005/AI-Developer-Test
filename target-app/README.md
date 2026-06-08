# Reto Técnico — AI Developer

Harness de IA que lee un requerimiento desde un Google Doc y lo implementa automáticamente sobre una aplicación Angular. El flujo completo — leer el doc, planificar, escribir código, revisar y verificar el build — se ejecuta sin intervención manual más allá de aprobar el plan.

---

## Video

https://youtu.be/3NeoqbsPwB8


## Arquitectura

El sistema tiene tres piezas que trabajan en cadena dentro del entorno de Claude Code:

```
Google Doc
    │
    ▼
┌───────────────────────────────┐
│  MCP Server (mcp-google-docs) │  ← Entregable 1
│  tool: get_google_doc         │
└──────────────┬────────────────┘
               │ texto del requerimiento
               ▼
┌───────────────────────────────┐
│  Skill /make-feature          │  ← Entregable 2
│  Planner → Implementer        │
│  → Reviewer → Build check     │
└──────────────┬────────────────┘
               │ escribe archivos
               ▼
┌───────────────────────────────┐
│  target-app (Angular 20)      │  ← App objetivo
└───────────────────────────────┘
               ▲
     PreToolUse hook             ← Entregable 3
     (scope + secret scanning)
```

---

## Estructura del repositorio

```
RETO-TECNICO IA/
├── mcp-google-docs/
│   ├── src/index.ts            # MCP server completo
│   ├── package.json
│   └── tsconfig.json
└── target-app/
    ├── .claude/
    │   ├── commands/
    │   │   └── make-feature.md # Definición de la skill
    │   ├── hooks/
    │   │   └── security-check.py
    │   └── settings.json       # Registro del hook PreToolUse
    ├── src/app/
    │   ├── data/people.data.ts
    │   ├── models/person.model.ts
    │   ├── services/people.service.ts
    │   ├── pages/directory/
    │   └── layout/
    └── CLAUDE.md               # Convenciones del proyecto para el harness
```

---

## Requisitos previos

- Node >= 18 / npm >= 9
- Claude Code CLI instalado y autenticado
- Python 3 disponible en el PATH (para el hook de seguridad)

---

## Setup

### 1. MCP Server

```bash
cd mcp-google-docs
npm install
npm run build        # compila a dist/index.js
```

Registrar el servidor en Claude Code (una sola vez):

```bash
claude mcp add google-docs node \
  "/ruta/absoluta/a/mcp-google-docs/dist/index.js"
```

Verificar que Claude Code lo reconoce:

```bash
claude mcp list
# google-docs   node   /ruta/.../dist/index.js   ✓ connected
```

### 2. App Angular

```bash
cd target-app
npm install
npm start            # dev server en http://localhost:4200
```

---

## Uso del harness

Con Claude Code abierto en `target-app/`, invocar:

```
/make-feature https://docs.google.com/document/d/<ID>/edit
```

El documento debe estar compartido como **"Cualquiera con el enlace puede ver"**.

El harness ejecuta estas fases en orden:

| Fase | Qué hace |
|------|----------|
| 1. Fetch | Lee el requerimiento vía MCP |
| 2. Convenciones | Lee CLAUDE.md y los archivos existentes |
| 3. Planner | Subagente genera plan estructurado |
| 4. Checkpoint | Presenta el plan y espera aprobación |
| 5. Implementer | Subagente escribe todo el código |
| 6. Reviewer | Subagente verifica checklist y corrige |
| 7. Build | Ejecuta `npm run build`, reintenta si falla |
| 8. Reporte | Muestra archivos creados/modificados y estado del build |

---

## Hook de seguridad

El archivo `.claude/hooks/security-check.py` se ejecuta automáticamente antes de cada `Write` o `Edit`. Hace dos validaciones:

**Scope de paths** — bloquea cualquier escritura fuera de `target-app/`. Previene que un agente modifique archivos del sistema o de otros proyectos.

**Secret scanning** — analiza el contenido línea por línea buscando:
- Claves de Google Cloud (prefijo `AIza` seguido de 35 caracteres alfanuméricos)
- JWTs en formato estándar de tres segmentos base64url
- Marcadores de service account JSON (campos de tipo y clave privada)
- Asignaciones o `console.log` donde el nombre de la variable contiene palabras sensibles como `key`, `token`, `secret` o `password`

Si detecta algún patrón, aborta con el número de línea y el tipo de patrón encontrado.

---

## Por qué `/make-feature` es mejor que promptear directo

Promptear directo a Claude sin estructura produce resultados inconsistentes porque cada conversación empieza desde cero, sin memoria de las convenciones del proyecto, sin plan explícito y sin verificación automática. `/make-feature` resuelve esto de cuatro maneras:

### 1. Contexto reproducible

La Fase 2 lee siempre los mismos archivos de referencia antes de escribir código. Cada invocación parte del mismo estado base: modelo de datos, patrones del componente existente, módulos disponibles. No depende de que el desarrollador recuerde incluir contexto en el prompt.

### 2. Plan con aprobación humana

El Planner produce un artefacto explícito antes de tocar el disco. El desarrollador puede rechazarlo, corregirlo o aprobarlo. Promptear directo colapsa planeación e implementación en un solo paso — si el modelo malinterpreta el requerimiento, ya escribió código incorrecto.

### 3. Subagentes especializados

Cada subagente tiene un rol acotado y recibe solo el contexto que necesita. El Implementer no razona sobre convenciones — recibe las restricciones como instrucciones. El Reviewer no implementa — solo verifica. Esta separación reduce las alucinaciones que ocurren cuando un agente intenta hacer demasiadas cosas a la vez.

### 4. Verificación con reintento

La Fase 7 corre el build real y, si falla, aplica un ciclo de corrección automática hasta tres veces. Con un prompt libre, un error de TypeScript requiere que el desarrollador lo copie, lo pegue de vuelta y pida una corrección manualmente.

---

## Decisiones de diseño

**Autenticación sin credenciales.** El MCP usa el endpoint público de exportación de Google Docs (`/export?format=txt`). Cualquier documento compartido públicamente es accesible sin OAuth ni claves API, lo que elimina la necesidad de gestionar credenciales en el repositorio.

**Envelope consistente en el MCP.** Todos los caminos de retorno — éxito, error de red, 403, 404, URL inválida — producen `{ ok: boolean, data|error: string }`. Esto permite que la skill maneje cualquier resultado con un solo `if/else` sin bloques de manejo adicionales.

**Hook como proceso externo, no como instrucción al modelo.** Registrar el hook en `settings.json` lo convierte en una restricción del runtime, no en una sugerencia al modelo. Claude no puede "olvidarse" de aplicarlo ni ser instruido para saltarlo desde el prompt.

**CLAUDE.md como fuente de verdad de convenciones.** En lugar de repetir las convenciones en cada prompt, la skill las lee desde el archivo en cada invocación. Si las convenciones del proyecto cambian, se actualiza CLAUDE.md y todas las invocaciones futuras las heredan automáticamente.
