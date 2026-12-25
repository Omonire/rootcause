# Security notes

This document records the security review done while building Rootcause. Re-check it before the
submission deadline if any dependency changes.

## Advisory review (checked 25 December 2026)

| Package | Version in this repo | Known issue reviewed | Status |
| --- | --- | --- | --- |
| `vite` | 8.4.x (latest) | CVE-2026-140097 / GHSA-p4f5-76q4-ffq7 — dev server RCE via virtual modules. Affected: 8.3.0–8.3.6, 8.2.0–8.2.4, 8.1.0–8.1.6, 8.0.x, < 6.4.6. Fixed in 8.3.7, 8.2.5, 8.1.7, 7.3.8, 6.4.6. | Not affected (newer than fixed line). The dev server is also bound to localhost, never `--host`. |
| `react-router-dom` | 7.18.8 | GHSA-x8j4-g9rr-8j87 (ReDoS in route matching), GHSA-2rq8-3rm6-2w8f, GHSA-qhgm-jj2j-75wj — fixed in 7.18.5 for framework issues, 7.18.3 for matching. | Not affected (7.18.8). This app uses the plain client router (`BrowserRouter`), not framework mode. |
| `express` | 5.3.0 | No advisory open against the 5.x line at review time. Express 4 had body-parser issues; 5 bundles patched versions. | OK. |
| `helmet` | 9.0.0 | Current major. | OK. |
| `express-rate-limit` | 8.7.x | Current major. | OK. |
| `@neondatabase/serverless` | 1.2.x | Current major. Uses HTTP fetch, no raw TCP pool. | OK. |
| `react`, `react-dom` | 19.3.x | No known advisory at review time. | OK. |
| `zod` | 4.6.x | No known advisory at review time. | OK. |

`npm run audit` is part of CI. Findings with a fix are resolved by updating dependencies.

During the build, `@vercel/node` was installed as a dev dependency for types. `npm audit`
reported high-severity issues in its transitive dependencies (`@fastify/busboy`, `path-to-regexp`,
`undici`, `tar`). The package is not needed, so it was removed. Final `npm audit --audit-level=high`
result: `found 0 vulnerabilities`. The runtime dependency tree has no known advisories, and Vercel
builds the `api/` function with its own toolchain.

Primary sources: GitHub Advisory Database, NVD, Vite security advisories, React Router security
advisories.

## Threats and mitigations

| Risk | Mitigation |
| --- | --- |
| Reading correct answers from the client | The start endpoint strips `skillId`, `correctIndex`, and `explanation`. Scoring runs on the server. |
| Spam or denial of service on write routes | Per-IP rate limits: 120/min for `/api` overall, 30/min for `start`, `evaluate`, `hints`. `trust proxy` is set for Vercel's proxy. |
| Malformed or hostile input | Zod schemas cap string lengths, array size (30), and integer ranges. Unknown keys are stripped. Question ids are allow-listed per topic. |
| Oversized request body | `express.json({ limit: '32kb' })`. |
| SQL injection | Parameterized tagged-template queries from the Neon driver. The only user value in a `WHERE` clause is a UUID checked by regex. |
| Cross-site scripting | React escapes output. CSP allows scripts from `'self'` only. No `dangerouslySetInnerHTML` anywhere. AI hint text is cleaned of markdown characters and length-capped, then rendered as text. |
| Clickjacking | `X-Frame-Options: DENY` and CSP `frameAncestors 'none'`. |
| MIME sniffing | `X-Content-Type-Options: nosniff`. |
| Secret leakage | Secrets live only in Vercel environment variables (server) or GitHub secrets (CI). `.env` is git-ignored and `.env.example` has empty values. No key is referenced in client code or Vite env (`VITE_*`). |
| Prompt injection through AI hints | The prompt uses only server-side skill data, never student text. Output is truncated and returned as plain text. Provider errors fall back to curated hints. |
| Slow provider calls | `AbortSignal.timeout(8000)` on AI requests. |
| Error detail leakage | The error middleware logs details server-side and returns `{ error: { code, message } }` with a generic message for 500s. |
| Open result lookup | Result ids are random UUIDv4 values; there is no listing endpoint. Results contain no personal data. |

## What is intentionally not here

- No accounts, cookies, or tracking. The welcome dialog uses `sessionStorage` only, to show once per
  session.
- No CSRF token: the API is JSON-only on the same origin and stores no session state. Cross-origin
  form posts cannot set `application/json` without a CORS preflight, which the app does not allow.
- No `Access-Control-Allow-Origin` header: the browser never calls the API from another origin.

## Reporting

This is a hackathon project. For any issue, open a private security advisory on the GitHub
repository or contact the repository owner.
