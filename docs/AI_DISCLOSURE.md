# AI use disclosure

ConstructEd 2026 permits AI assistants and coding agents and encourages disclosure. This page
records how AI was used.

## In the build process

- An AI coding agent (Freebuff) helped scaffold the repository, write the diagnostic engine and
  its unit tests, draft the React pages and styles, and draft this documentation.
- The author set the product direction, chose the problem, reviewed the code, and owns every
  decision in the repository.

## In the product

- **Diagnosis uses no AI.** Scoring and root-cause tracing are deterministic graph algorithms in
  `src/shared/engine.ts`.
- **Hints are curated by default.** Every skill has a hand-written tip and rationale in
  `src/shared/content.ts`. No AI key is needed to run the app.
- **AI hints are optional.** If `AI_PROVIDER` (`openai` or `gemini`) and `AI_API_KEY` are set on
  the server, `POST /api/hints` asks the provider for a short hint for one skill and falls back to
  the curated text on any error. The student sees a label that says which source answered.
- AI output never changes scores, gaps, or the plan.

## Content

All questions, answer keys, explanations, and curated tips were written for this project. No
student data is used or stored.
