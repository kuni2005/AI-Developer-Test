# make-feature

Implement a feature described in a Google Doc into the target-app Angular project.

**Invocation:** `/make-feature <google-doc-url>`

---

## Execution protocol

Work through these phases in strict order. Do not skip phases or merge them.

---

### Phase 1 — Fetch the requirement

Call the MCP tool `mcp__google-docs__get_google_doc` with:
```
url: "$ARGUMENTS"
```

Parse the JSON response:
- If `ok` is `false`: stop immediately and tell the user: `Cannot read the document: <error>`.
- If `ok` is `true`: the full requirement text is in `data`. Keep it in memory for every subsequent phase.

---

### Phase 2 — Read project conventions

Read these files in full before writing a single line of code. They are the ground truth for every decision the implementer will make:

| File | What to extract |
|---|---|
| `CLAUDE.md` | Naming rules, stack, conventions summary |
| `src/app/models/person.model.ts` | Data model and `Area` type |
| `src/app/services/people.service.ts` | Service pattern |
| `src/app/pages/directory/directory.ts` | Component class pattern (signals, inject, standalone) |
| `src/app/pages/directory/directory.html` | Template pattern (`@for`, `@if`, ng-zorro usage) |
| `src/app/pages/directory/directory.scss` | SCSS pattern |
| `src/app/app.config.ts` | How providers and icons are registered |
| `src/app/app.routes.ts` | Routing pattern |

Hard constraints extracted from the codebase (never violate these):
- Selectors: `app-*`
- File names: `<name>.ts` / `<name>.html` / `<name>.scss` — no `.component.` infix
- Standalone components — no NgModules
- State via Angular `signal()`, not class fields
- UI: ng-zorro-antd components only (`NzTableModule`, `NzTagModule`, `NzModalModule`, `NzDrawerModule`, etc.)
- Template control flow: `@for` / `@if` (Angular 17+ syntax — never `*ngFor` / `*ngIf`)
- Prettier: `printWidth: 100`, `singleQuote: true`
- No new NgModule declarations — add new imports directly in the component's `imports: []` array

---

### Phase 3 — PLANNER subagent

Spawn a **Plan** subagent with `subagent_type: "Plan"`. Give it:
- The full requirement text from Phase 1
- The conventions summary from Phase 2
- The current file tree of `src/app/`

Ask it to produce a structured plan with exactly these sections:

```
## Feature summary
One paragraph describing what will be built.

## Files to CREATE
- <path> — <reason>

## Files to MODIFY
- <path> — <what changes and why>

## Implementation order
Numbered list — dependencies first (model → service → component → route).

## ng-zorro modules needed
List every NzXxxModule the implementation will import.

## Signals and state
List every signal the implementation will use and its type.

## Out of scope
What the requirement explicitly excludes.
```

---

### Phase 4 — Checkpoint ✋

**Stop. Present the plan to the user.** Do not write any file until the user approves.

Format the plan clearly using the sections from Phase 3. Then ask:

> "Does this plan look correct? Type **yes** to proceed with implementation, or describe what to change."

If the user requests changes, update the plan and ask again. Only proceed when the user explicitly approves.

---

### Phase 5 — IMPLEMENTER subagent

Spawn a **general-purpose** subagent (`subagent_type: "general-purpose"`) to write all the code.

Pass it:
- The approved plan from Phase 3/4
- The full requirement text
- The conventions from Phase 2 (hard constraints section verbatim)
- The list of existing files it must NOT break
- Explicit instruction: **write the code, do not explain it**

The subagent must:
1. Follow the implementation order from the plan exactly
2. Create each new file completely — no `// TODO` stubs
3. When modifying an existing file: read it first, then make the minimal diff that implements the feature
4. Register any new `NzXxxModule` in the component's `imports: []`
5. If a new route is needed: add it to `app.routes.ts`
6. If a new icon is needed: import it in `app.config.ts` and add it to the `ICONS` array
7. Never add `console.log`, debug code, or comments that describe what the code does

---

### Phase 6 — REVIEWER subagent

Spawn a second **general-purpose** subagent to review the implementation.

Pass it:
- The requirement text
- The approved plan
- The hard constraints from Phase 2
- Instruction: read every file that was created or modified and verify:

```
CHECKLIST (answer yes/no for each):
[ ] Every acceptance criterion in the requirement is implemented
[ ] No file was written outside target-app/
[ ] Selectors follow app-* convention
[ ] No .component. infix in filenames
[ ] All components are standalone (no NgModule)
[ ] State uses signal(), not plain class fields
[ ] Templates use @for / @if, not *ngFor / *ngIf
[ ] All ng-zorro modules are imported in the component's imports[]
[ ] No console.log or debug artifacts
[ ] No hardcoded credential strings
```

If any item is **no**: the reviewer must apply the fix directly (not just report it). After fixes, confirm the checklist is fully green.

---

### Phase 7 — Build verification

Run the build from the project root:

```bash
cd "/Users/mathias/Downloads/RETO-TECNICO IA/target-app" && npm run build 2>&1
```

**If the build fails:**
1. Read the full error output carefully
2. Identify the root cause (type error, missing import, wrong selector, etc.)
3. Fix it in the minimum number of files required
4. Re-run `npm run build`
5. Repeat up to **3 times**

If the build still fails after 3 attempts, stop and report the remaining errors to the user with the exact TypeScript/Angular error messages.

**If the build passes:** report success.

---

### Phase 8 — Final report

Print a concise summary:

```
## ✓ Feature implemented

**Requirement:** <one-line summary>

**Files created:**
- <path>

**Files modified:**
- <path> — <what changed>

**Build:** passed

**To view:** npm start → http://localhost:4200
```
