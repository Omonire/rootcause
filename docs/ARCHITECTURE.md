# Architecture

## Overview

Rootcause is one repository with two build targets on Vercel:

1. **Static client** — React 19 single-page app built by Vite 8 into `dist/`.
2. **One serverless function** — `api/index.ts` re-exports the Express 5 app in `server/app.ts`.
   `vercel.json` rewrites every `/api/*` request to that function and every other path to
   `index.html`.

The browser only talks to one origin. There is no CORS layer and no API base URL to configure.

## Request flow

### Start a diagnostic

```
POST /api/diagnostics/start  { topicId }
  → rate limit (30/min/IP)
  → Zod shape check
  → getClosure(topicId) + getDiagnosticQuestions(topicId)
  → strip skillId, correctIndex, explanation
  → { topicId, topicName, questions }
```

The client never receives the answer key, so the quiz cannot be read out of the network response.

### Evaluate answers

```
POST /api/diagnostics/evaluate  { topicId, answers }
  → rate limit
  → Zod shape check
  → allow-list against the topic's question ids, drop duplicates
  → evaluateDiagnostic(topicId, answers)     (pure function)
  → store.save(result) → UUID or null
  → { result, shareId }
```

Storage failure never blocks the result. When `shareId` is `null` the UI hides the share button and
says so.

### Load a shared result

```
GET /api/results/:id
  → UUID regex check
  → store.get(id)
  → { result, createdAt } or 404
```

### Hint

```
POST /api/hints  { topicId, skillId }
  → rate limit
  → skill must be in the topic closure
  → hintForSkill(skillId):
       no key        → curated hint
       key present   → provider call (8 s timeout, output cleaned and capped)
       any failure   → curated hint
  → { text, source: 'curated' | 'ai' }
```

## The diagnostic engine

[`src/shared/engine.ts`](../src/shared/engine.ts) is pure: no database, no network, no clock except
an injectable `now` argument. Given a topic and answers it returns:

- `nodes` — every skill in the closure with status `mastered | gap | blocked | unseen` and two flags,
  `isTarget` and `onFocusPath`.
- `rootCause` — the earliest gap, or `null`.
- `focusPath` — a shortest path from root cause to target over "prerequisite of" edges.
- `plan` — all gaps sorted by grade/prerequisite order with tips.
- `strengths`, `gaps`, `review`, `score`.

### Definitions

- **Closure**: the target skill and every transitive prerequisite.
- **Mastered**: every question for that skill answered correctly.
- **Gap**: at least one question for that skill answered incorrectly or left blank.
- **Blocked**: not tested directly, but at least one ancestor is a gap.
- **Root gap**: a gap with no gap among its ancestors.
- **Root cause**: the root gap with the earliest grade; ties break by name. If the student mastered
  the target but missed an earlier skill, the result says "Hidden gap" so the success is not falsely
  read as full mastery.

### Why ties go to the earlier grade

When two gaps are independent (for example fractions and integers), both must be fixed. The plan
lists both. The single "root cause" headline names the one with the earliest grade, because that is
the one most likely to unlock the other if the graph later links them, and because it is the
cheapest place to rebuild confidence.

## Storage

`server/store.ts` exposes one interface, `ResultStore`:

- `NeonStore` when `DATABASE_URL` is set. It uses `@neondatabase/serverless` over HTTP, which suits
  serverless functions (no pool to exhaust). It creates the table lazily with
  `CREATE TABLE IF NOT EXISTS`. Any database error is logged and swallowed; `save` returns `null`.
- `MemoryStore` otherwise. Bounded to 500 entries, oldest evicted first. Used for tests and local
  development. It resets on function cold starts, which is fine for a demo.

Schema in [`db/schema.sql`](../db/schema.sql). Only the topic id, the scored result JSON, and a
timestamp are stored. No names, emails, or accounts exist.

## Client

| File | Role |
| --- | --- |
| `src/App.tsx` | Boot screen, welcome dialog, animated routes, curtain wipe, scroll manager |
| `src/pages/Landing.tsx` | Hero with pointer-reactive constellation, scroll parallax, marquee, problem, method bento, topics, CTA |
| `src/pages/Diagnostic.tsx` | Topic picker → question cards → analysis overlay → hand-off to result |
| `src/pages/Result.tsx` | Score ring, root cause card, SVG skill map, study plan, review, hints, share |
| `src/components/SkillMap.tsx` | Layered SVG map: grades as columns, edges from prerequisite to dependent |
| `src/lib/api.ts` | Typed fetch wrapper with a user-safe `ApiError` |

The result is passed through router state and mirrored to `sessionStorage`, so `/result` works
after a refresh in the same tab. `/r/:id` always fetches from the API.

### Motion and accessibility

- `MotionConfig reducedMotion="user"`, plus a CSS `prefers-reduced-motion` reset, turns off motion
  for users who ask for it.
- All interactive choices are real buttons with `aria-pressed`, progress exposes `progressbar`
  values, the analysis overlay is a live region, and a skip link jumps to main content.
- The skill map is an SVG with a text role and `<title>` tooltips per node, plus a legend and a
  text focus-path list, so the same information is available without colour.

## Error handling

Express routes rely on Express 5's async error forwarding. A single error middleware distinguishes
bad JSON from unexpected errors. Bad input returns `400` with `invalid_input`; unknown topics return
`404`; unexpected errors return `500` with a generic message, and the real error goes to the server
log only.

## Build and CI

- `npm run build` = `typecheck` (two tsconfigs: browser `src`, and server `server` + `api` +
  `src/shared` + `tests`) then `vite build`.
- `.github/workflows/ci.yml`: lint, typecheck, tests, build, audit on every push and pull request.
- `.github/workflows/deploy.yml`: optional CLI deploy to Vercel when `VERCEL_TOKEN`,
  `VERCEL_ORG_ID`, and `VERCEL_PROJECT_ID` exist.
- `.github/workflows/codeql.yml`: CodeQL static analysis for JavaScript and TypeScript.
- `.github/dependabot.yml`: weekly npm and GitHub Actions update checks.
