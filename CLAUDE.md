# Mushmallow English — notes for coding agents

@AGENTS.md

- Plan and decisions: `docs/PLAN.md`. Work phase by phase; do not start the next phase without the owner's go-ahead.
- UI text is Vietnamese; English learning material keeps `lang="en"` on its element.
- Learning content lives in `content/` as JSON validated by `src/lib/content/schema.ts`. Never hard-code lessons, vocabulary or questions in components. Every item carries `meta.reviewStatus` (`ai_draft` until the owner approves), author and sources.
- Never show invented numbers as user data: use `value={null}` / empty states, or label samples as illustrations.
- Page background is pastel blue (owner's choice); cards are white. Colours: use the pastel tokens (`butter`, `blush`, `sky`, `sage`, `lavender` with `-soft` / `-ink`) from `src/app/globals.css`; text on a `-soft` background uses the matching `-ink`.
- shadcn's registry is not reachable from the cloud sandbox; UI primitives in `src/components/ui` are hand-written in shadcn style on `radix-ui`.
- Database: Supabase. Schema, RLS and search live in `supabase/migrations/*.sql` (never edit an applied migration; add a new one). `npm run db:test` applies them to a local PostgreSQL with a Supabase shim and runs the RLS tests (`PGHOST=/tmp PGPORT=54329` in the cloud sandbox). Learner tables are private per user; rows holding scores, XP or AI feedback are written by the server only; `answer_keys` are never readable from the browser.
- Auth: `@supabase/ssr`. `src/proxy.ts` refreshes the session and guards personal routes (`src/lib/auth/routes.ts`); `src/lib/auth/dal.ts` is the only place that reads the current user. Session reads in pages sit inside `<Suspense>` (Cache Components). Setup steps for the owner: `docs/SUPABASE_SETUP.md`.
- Content pipeline: `npm run content:validate`, `npm run content:seed` (needs `DATABASE_URL`, or `SUPABASE_PROJECT_REF` + `SUPABASE_ACCESS_TOKEN` for the Management API). On `main`, `.github/workflows/database.yml` migrates and seeds using the `SUPABASE_DB_URL` secret. Without that secret: `npm run db:migrate:api` (Management API; in the cloud sandbox add `NODE_USE_ENV_PROXY=1` and use `SUPABASE_ACCESS_TOKEN=proxy-injected`).
- Content layout: `content/foundation/grade-N/units.json` lists the textbook units; lessons, word lists (`vocabulary`, `collocation`, `phrasal_verb`) and exercises point at a unit by number. Pages render from these JSON files (`src/lib/content/repository.ts`, server-only); the database copy serves grading and progress, so re-seed after changing content. Site search (`src/lib/content/search-index.ts`) reads the JSON files, so it needs no seed.
- Grading happens only in the database (`grade_exercise` RPC, called from the `gradeExercise` server action). Pages pass questions through `toPublicQuestion`, which strips answers and explanations.
- Mushmallow Chinese (`mushmallow-chinese/`) is a separate app served by this site under `/chinese`: `prebuild` runs `scripts/build-chinese.sh`, which exports it to `public/chinese` (git-ignored); `next.config.ts` rewrites `/chinese/*` to the `.html` files.
- Before committing: `npm run check`, `npm run build`, `npm run db:test`, `npm run test:e2e`.
