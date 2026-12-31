# Rootcause

**Find the gap. Unlock the topic.**

Rootcause is a multi-subject learning diagnostic prototype. A student picks a topic that feels hard,
answers a short set of questions, and gets a provisional signal about an earlier skill that may be
blocking progress. The result includes a prerequisite map, an ordered study plan, and a question review.
It currently covers mathematics, biology, physics, chemistry, English language, and computer science.

Built for **ConstructEd 2026** (LeapOn) — thematic track *Understand and Diagnose*, submission
track *App / Software Development*.

- Live app: `https://rootcause.vercel.app` (set after the first deploy)
- Repository: `https://github.com/Omonire/rootcause`
- License: MIT

---

## The problem

Grades tell a student *what* went wrong. They do not tell *why*. When a student misses a question on
quadratic equations, the real gap is often factoring, polynomials, or even order of operations from
years earlier. Standard practice sets repeat the whole unit, so the student keeps practising the
wrong thing and loses confidence.

Rootcause treats a wrong answer as a symptom. It traces the dependency chain, names the earliest
gap, and gives a plan that starts there.

## What it does

1. **Pick a topic** — choose from mathematics, biology, physics, chemistry, English language, or computer science.
2. **Answer a diagnostic** — answer the available checks for the selected topic and its prerequisites. Answers are scored on the server; correct answers are never sent to the browser.
3. **Get the root cause** — a colour-coded prerequisite map, the focus path from the earliest gap
   to the target topic, an ordered study plan, and a review of every question.
4. **Ask for a hint** — curated hints work out of the box. If an AI provider key is set, the hint
   layer can rewrite them in a warmer voice, with automatic fallback.
5. **Share the result** — a short link (`/r/:id`) stores the result in Neon Postgres so a teacher or
   tutor can open the same map and plan.

## How the diagnosis works

The engine is pure TypeScript in [`src/shared/engine.ts`](src/shared/engine.ts). It has no I/O, so
it runs on the server, in tests, and in the browser.

- **Skill graph** — 29 skills across six subject areas, with directed prerequisite edges
  ([`src/shared/content.ts`](src/shared/content.ts)).
- **Graph validation** — prerequisite references, duplicate edges, self-dependencies, and cycles
  are checked before a closure is used. Invalid graphs fail explicitly instead of recursing forever.
- **Closure and order** — the target plus every transitive prerequisite, returned in deterministic
  prerequisite-first topological order. Grade and skill name break ties without overriding dependencies.
- **Scoring** — correct responses mark skills mastered; incorrect responses mark candidate gaps;
  unanswered responses remain unseen and are not treated as proof of a misconception.
- **Candidate root cause** — the earliest candidate gap without an earlier candidate gap among its
  prerequisites. Mathematics currently has one question per skill; the five added subject areas have
  two checks per skill. All findings remain provisional because the bank has not been calibrated with
  real learner outcomes or repeated attempts.
- **Focus path** — deterministic shortest chain of "is a prerequisite of" edges from the candidate
  root to the target.
- **Plan** — candidate gaps in prerequisite-first order, each with a curated tip and a reason.

Worked example: a student misses *algebraic expressions* and *linear equations*. Both are gaps, but
the root cause is *algebraic expressions* because nothing below it is missing. The plan starts
there.

## Architecture

```
Browser (React + Vite SPA)
   │  same-origin fetch  /api/*
   ▼
Vercel (static files + one serverless function)
   ├── /api/*  → Express app (api/index.ts → server/app.ts)
   │                 ├── validation (Zod)
   │                 ├── rate limits + Helmet
   │                 ├── diagnostic engine (src/shared/engine.ts)
   │                 ├── hint layer (curated, optional AI)
   │                 └── result store (Neon Postgres or in-memory)
   └── /*      → dist/index.html (SPA fallback)
```

| Layer | Choice | Why |
| --- | --- | --- |
| Client | React 19, Vite 8, TypeScript, React Router, Motion | Fast static build on Vercel, small runtime |
| API | Express 5 on Vercel serverless functions | One origin, no separate server to host |
| Validation | Zod 4 | Strict input checks on every write route |
| Database | Neon Postgres (`@neondatabase/serverless`) | HTTP driver fits serverless; table created on first use |
| Hints | Curated text; optional OpenAI or Gemini | App works fully with no AI key |
| Tests | Vitest | Fast unit tests for the engine and content graph |
| CI/CD | GitHub Actions + Vercel | Lint, typecheck, tests, build, audit, deploy |

Full details are in [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).

## Security

- **Strict headers** through Helmet: CSP (self only, allow-listed Google Fonts), `nosniff`,
  `frameAncestors: none`, referrer policy, permissions policy. `vercel.json` also sets headers on
  static files.
- **Rate limits** per IP: 120 requests/min for `/api`, 30 requests/min for write routes
  (`start`, `evaluate`, `hints`).
- **Input validation** with Zod on every body, plus an allow-list check that each answer belongs to
  the topic. Unknown question ids and duplicate answers are dropped.
- **Answer hiding**: the start endpoint sends questions and options only. Correct indexes,
  explanations, and skill labels stay on the server.
- **Body size cap** of 32 KB, `x-powered-by` disabled, 8-second timeout on AI provider calls.
- **UUID check** before any database query on the results route.
- **Share-link access**: results are intentionally readable by anyone who has the UUID share link.
  There is no account-based ownership or authenticated teacher/student boundary in this release;
  do not store sensitive student information in diagnostic results.
- **Safe errors**: the client gets a short message and code. Details go to server logs only.
- **Dependency hygiene**: Vite 8.4.x and React Router 7.18.8 are current patched releases. See
  [`docs/SECURITY.md`](docs/SECURITY.md) for the advisory review done during the build.
- **No secrets in the client**. `DATABASE_URL` and AI keys are server-only environment variables.

## AI use disclosure

Hackathon rules allow AI tools and encourage disclosure.

- **AI coding assistant**: an AI coding agent (Freebuff) helped scaffold the app, write tests, and
  draft documentation under the author's direction and review.
- **AI in the product**: the app does **not** need AI to run. Diagnosis is a deterministic graph
  algorithm and explanations are curated. An optional hint layer can call OpenAI or Gemini when
  `AI_PROVIDER` and `AI_API_KEY` are set; without them, curated hints are returned. No AI output
  affects scoring.

## Getting started

Requirements: Node.js 22.12 or newer (tested on Node 24), npm 11.

```bash
npm install
cp .env.example .env          # add DATABASE_URL for persistent local testing
npm run dev                   # Vite on http://localhost:5173 (proxies /api to :3001)
npm run dev:api               # Express API on http://localhost:3001 (second terminal)
```

Run the full app from one process, as it runs on Vercel:

```bash
npm run build
npm start                     # http://localhost:3003 (static dist + /api)
```

### Environment variables

| Name | Required | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | **Yes in production** | Pooled Neon Postgres connection string. Required on Vercel so shareable results persist. Optional only for local development, where the in-memory adapter is used. |
| `PORT` | No | Local server port for `npm start`. Default `3003`. |
| `AI_PROVIDER` | No | `openai` or `gemini`. Both this and `AI_API_KEY` are needed to turn AI hints on. |
| `AI_API_KEY` | No | Provider API key. Server-only. |
| `AI_MODEL` | No | Overrides the default model (`gpt-4o-mini` or `gemini-2.0-flash`). |

Vercel deploy secrets (GitHub Actions, not app runtime): `VERCEL_TOKEN`, `VERCEL_ORG_ID`,
`VERCEL_PROJECT_ID`.

### Database schema

[`db/schema.sql`](db/schema.sql) holds the single table:

```sql
CREATE TABLE IF NOT EXISTS diagnostic_results (
  id UUID PRIMARY KEY,
  topic_id TEXT NOT NULL,
  result JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
```

The API creates it on first use. The production API requires `DATABASE_URL`; without it, production startup fails instead of silently using temporary memory storage. Local development can still omit it and use the in-memory adapter.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Vite dev server with `/api` proxy |
| `npm run dev:api` | Local Express API with watch mode |
| `npm run build` | Typecheck, then build `dist/` |
| `npm start` | Serve `dist/` and `/api` from Express |
| `npm run typecheck` | `tsc` for client and server configs |
| `npm run lint` | ESLint over the repo |
| `npm test` | Vitest unit tests |
| `npm run audit` | `npm audit --audit-level=high` |

## API

| Method | Path | Body | Response |
| --- | --- | --- | --- |
| `GET` | `/api/health` | — | `{ ok, storage, ai }` |
| `GET` | `/api/topics` | — | `{ topics: [...] }` |
| `POST` | `/api/diagnostics/start` | `{ topicId }` | `{ topicId, topicName, questions: [{ id, prompt, options }] }` |
| `POST` | `/api/diagnostics/evaluate` | `{ topicId, answers: [{ questionId, selectedIndex }] }` | `{ result, shareId }` |
| `GET` | `/api/results/:id` | — | `{ result, createdAt }` |
| `POST` | `/api/hints` | `{ topicId, skillId }` | `{ text, source: 'curated' \| 'ai' }` |

Errors always use `{ "error": { "code", "message" } }`.

## Deploying to Vercel

1. Create a Neon project and copy the pooled connection string.
2. Import this repository in Vercel. The framework preset is Vite; `vercel.json` sets the build
   command, output directory, rewrites, and headers.
3. Add `DATABASE_URL` in the Vercel project's Environment Variables (Production and Preview).
   Optionally add `AI_PROVIDER`, `AI_API_KEY`, `AI_MODEL`.
4. Deploy. Pushes to `main` deploy through the Vercel Git integration, or through
   `.github/workflows/deploy.yml` when the three `VERCEL_*` secrets exist.
5. Check `https://<your-domain>/api/health`: it should report `"storage": "neon"`.

## Project layout

```
api/index.ts               Vercel serverless entry (re-exports the Express app)
server/app.ts              Express routes, security middleware, error handler
server/store.ts            Neon store with bounded in-memory fallback
server/ai.ts               Optional OpenAI / Gemini hint adapters with fallback
server/dev.ts              Local server: API + built client
src/shared/content.ts      Skill graph, topics, question bank, curated tips
src/shared/engine.ts       Pure diagnostic engine + tests' unit under test
src/pages/                 Landing, Diagnostic, Result
src/components/            Nav, SkillMap, Logo, Reveal, Footer
src/lib/api.ts             Typed API client
src/styles/global.css      Design system and all styling
tests/engine.test.ts       Engine and content tests
db/schema.sql              Neon schema
docs/                      Architecture, security review, AI disclosure
.github/                   CI, deploy workflow, CodeQL, Dependabot
```

## Honest assessment against ConstructEd's judging criteria

| Criterion | Current evidence | Real gap |
| --- | --- | --- |
| Clarity and significance — 30% | The problem is clear: scores show performance but often hide prerequisite gaps. | The submission needs stronger evidence from learners and educators showing how often this happens and who is most affected. |
| Creativity and originality — 25% | Rootcause uses a prerequisite graph to trace a missed topic toward earlier candidate gaps. | Knowledge graphs and diagnostic tutors already exist. Our current differentiation is modest; we need to prove that the evidence and follow-up loop are more useful, not just describe the graph as novel. |
| Quality of solution or prototype — 25% | The prototype has a topic picker, server-scored diagnostics, a prerequisite map, study plan, review, optional hints, and shareable results. It now covers six subject areas. | Coverage is still a small curated sample. There is no full lesson experience, no persisted retest loop, no student/teacher accounts, and no validated live-class workflow. |
| Evaluation and planning — 20% | Unit tests check graph validity, scoring behavior, and API boundaries. An evaluation protocol is documented in [`docs/EVALUATION.md`](docs/EVALUATION.md). | Unit tests do not prove learning impact. We have not run a learner pilot, measured diagnostic accuracy, tested accessibility with learners, or compared learning before and after remediation. No efficacy claim is being made. |

## Roadmap

- Increase curriculum depth within each of the six subjects, with curriculum review by qualified educators.
- Add misconception-specific distractors and multi-step diagnostic items.
- Add a retest flow using new questions, then persist before/after evidence.
- Add student ownership and teacher authorization before building class-level analytics.
- Run a small, consent-based learner pilot and publish the methodology and results.
- Complete keyboard, screen-reader, and mobile accessibility testing.

## Known limitations

- Mathematics currently has one question per skill; the five new subject areas have two checks per skill. A wrong response is still only a provisional signal. The distractors and question difficulty have not been validated with learners, and even two items are not enough to confirm a misconception reliably.
- Learning hints provide explanations and next steps, but the current plan does not track completion or award mastery after remediation. Retesting with unseen questions is not implemented.
- Share links are bearer links. Authentication, per-student ownership, and teacher authorization
  are not implemented.
- Unit tests validate software behavior, not learning outcomes. No real learner pilot, diagnostic accuracy study, or measured learning-gain evaluation has been completed.
- Database behavior is covered by the existing store implementation, but the integration tests exercise API validation and routing with the in-memory store; they do not prove a live Neon connection or production authorization behavior.

## Testing

Run `npm test` for engine and API boundary tests, `npm run typecheck` for both TypeScript
configurations, `npm run lint` for ESLint, and `npm run build` for the production client build.
Run `npm run audit` to inspect high-severity dependency advisories. Test results should be reported
from the CI run for the exact commit; do not infer a pass from a successful push.

## License

MIT © Omonire Oghene-Ovie Great
