# Reto Técnico — AI Developer

## Objetivo del reto

Construir un **harness de IA** que tome un requerimiento redactado en un Google Doc y lo implemente automáticamente sobre esta app Angular. No se implementan features a mano — la herramienta los implementa sola.

## Los 3 entregables

### 1. MCP Server (TypeScript, desde cero)
- Una tool que recibe la URL de un Google Doc y devuelve su contenido en texto
- Autenticación: export público (`https://docs.google.com/document/d/<id>/export?format=txt`) con doc compartido como "cualquiera con el enlace"
- Envelope consistente: `{ ok: true, data: string }` o `{ ok: false, error: string }`
- Maneja errores: documento inexistente, sin permisos, URL mal formada
- Sin secretos en el repositorio

### 2. Skill de Claude Code: `/make-feature`
Invocación: `/make-feature <url-del-google-doc>`

La skill debe:
- Leer el requerimiento vía el MCP
- Leer las convenciones del repositorio antes de escribir código (estructura, estilo, estado)
- Planificar: definir archivos a crear/modificar y su orden, con punto de control antes de aplicar cambios
- Usar **subagentes especializados**: planner → implementer → reviewer
- Verificar build/typecheck con iteración automática ante fallos

### 3. Hook de seguridad (`.claude/settings.json` — PreToolUse)
Intercepta Write y Edit. Hace dos validaciones:
- **Scope de paths**: bloquea escrituras fuera de `target-app/`
- **Secret scanning**: busca en el contenido patrones de credenciales:
  - Claves de Google: `AIza...`
  - JWTs: `eyJ...`
  - Service account JSON
  - Variables con `key`, `token`, `secret`, `password` en console.log o asignaciones

Si detecta algún patrón, aborta con mensaje indicando qué patrón y en qué línea.

## Esta app Angular (target-app)

**Stack:** Angular 20 + ng-zorro-antd + SCSS + TypeScript 5.9

**Estructura de archivos:**
```
src/app/
  data/people.data.ts        # Datos mock (18 personas)
  models/person.model.ts     # Interface Person + type Area
  services/people.service.ts # PeopleService.getAll()
  pages/directory/           # Página principal: tabla de personas
  layout/navbar/             # Navbar lateral colapsable
  layout/topbar/             # Barra superior
```

**Modelo de datos (Person):**
```typescript
interface Person {
  id: number;
  name: string;
  area: Area; // 'Tecnología' | 'Producto' | 'Personas' | 'Comercial' | 'Finanzas'
  role: string;
  email: string;
  hireDate: string; // 'YYYY-MM-DD'
  manager: string;
}
```

**Convenciones del proyecto:**
- Componentes: selector `app-*`, archivos `.ts` / `.html` / `.scss` (sin `.component.`)
- UI components: ng-zorro-antd (`NzTableModule`, `NzTagModule`, `NzTypographyModule`, etc.)
- State: Angular signals (`signal()`)
- Standalone components (no NgModules)
- Prettier: `printWidth: 100`, `singleQuote: true`
- Templates: sintaxis de control flow de Angular 17+ (`@for`, `@if`)

## Features a implementar (los Google Docs del reto)

### Doc 1 — Filtrar el directorio por área (warm-up)
- Selector de áreas sobre la tabla
- Al seleccionar, muestra solo personas de esa área
- Opción "Todas" restablece la vista completa
- El contador ("X personas") se actualiza con el filtro
- Fuera de alcance: filtros combinados, persistencia

### Doc 2 — Ver el detalle de una persona (completo)
- Clic en una fila abre panel lateral o modal con detalle completo
- Muestra: nombre, área, rol, email, fecha de ingreso, manager
- Botón y tecla Escape cierran el panel
- Fila seleccionada permanece resaltada mientras el panel está abierto
- Email como enlace `mailto:`
- Fecha en formato legible ("15 de marzo de 2022")
- Iniciales en lugar de avatar real
- Fuera de alcance: edición, foto real

## Comandos útiles

```bash
npm install    # instalar dependencias
npm start      # ng serve — dev server en localhost:4200
npm run build  # build de producción
```

## Criterios de evaluación (en orden de importancia)

1. Funcionamiento del MCP: lee correctamente un Google Doc
2. Diseño del MCP: envelope consistente, manejo de errores, autenticación documentada
3. El feature generado funciona sin romper la app existente
4. Calidad del harness: estructura real (convenciones, planeación, subagentes, verificación)
5. Criterio de ingeniería: código mantenible, decisiones documentadas
6. README + video explicando qué se construyó y por qué
