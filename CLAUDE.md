# Mushmallow English — notes for coding agents

@AGENTS.md

- Plan and decisions: `docs/PLAN.md`. Work phase by phase; do not start the next phase without the owner's go-ahead.
- UI text is Vietnamese; English learning material keeps `lang="en"` on its element.
- Learning content lives in `content/` as JSON validated by `src/lib/content/schema.ts`. Never hard-code lessons, vocabulary or questions in components. Every item carries `meta.reviewStatus` (`ai_draft` until the owner approves), author and sources.
- Never show invented numbers as user data: use `value={null}` / empty states, or label samples as illustrations.
- Page background is pastel blue (owner's choice); cards are white. Colours: use the pastel tokens (`butter`, `blush`, `sky`, `sage`, `lavender` with `-soft` / `-ink`) from `src/app/globals.css`; text on a `-soft` background uses the matching `-ink`.
- shadcn's registry is not reachable from the cloud sandbox; UI primitives in `src/components/ui` are hand-written in shadcn style on `radix-ui`.
- Before committing: `npm run check`, `npm run build`, `npm run test:e2e`.
