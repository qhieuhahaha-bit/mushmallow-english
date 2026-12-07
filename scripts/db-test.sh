#!/usr/bin/env bash
# Applies every migration to a throwaway database on a local PostgreSQL and
# runs the RLS tests. Usage: PGHOST=/tmp PGPORT=54329 scripts/db-test.sh
set -euo pipefail
cd "$(dirname "$0")/.."
DB="${TEST_DB:-mm_test}"
PSQL=(psql -X -q -t -A -v ON_ERROR_STOP=1 -U "${PGUSER:-postgres}")

"${PSQL[@]}" -d postgres -c "drop database if exists $DB" -c "create database $DB"
"${PSQL[@]}" -d "$DB" -f supabase/tests/supabase-shim.sql
for f in supabase/migrations/*.sql; do
  echo "apply $f"
  "${PSQL[@]}" -d "$DB" -f "$f"
done
"${PSQL[@]}" -d "$DB" -f supabase/tests/rls.test.sql 2>&1 | sed -e 's/^psql:[^ ]* NOTICE:  //' -e '/^$/d' -e '/^{/d'

# Seed the real content twice (must be idempotent) and check it is searchable.
SEED_URL="postgresql://${PGUSER:-postgres}@localhost/$DB?host=${PGHOST:-/tmp}&port=${PGPORT:-5432}"
DATABASE_URL="$SEED_URL" npx tsx scripts/content-seed.mts
DATABASE_URL="$SEED_URL" npx tsx scripts/content-seed.mts
"${PSQL[@]}" -d "$DB" <<'SQL'
do $$
begin
  if (select count(*) from public.lessons) < 1 then raise exception 'SEED TEST FAILED: no lessons'; end if;
  if (select count(*) from public.lexical_items) < 1 then raise exception 'SEED TEST FAILED: no vocabulary'; end if;
  if (select count(*) from public.lexical_examples) <> (select count(distinct (item_id, position)) from public.lexical_examples)
    then raise exception 'SEED TEST FAILED: examples duplicated by re-seeding'; end if;
  if (select count(*) from public.lexical_items where headword = 'invent' and type = 'word') <> 2
    or (select count(distinct program) from public.lexical_items where headword = 'invent') <> 2
    then raise exception 'SEED TEST FAILED: a word shared by both programs needs one row per program'; end if;
  if (select count(*) from public.content_meta where review_status = 'ai_draft') < 2 then raise exception 'SEED TEST FAILED: provenance missing'; end if;
  if not exists (select 1 from public.search_all('moi truong') where title = 'environment') then raise exception 'SEED TEST FAILED: search'; end if;
  if not exists (select 1 from public.search_all('hien tai don') where kind = 'lesson') then raise exception 'SEED TEST FAILED: lesson search'; end if;
  raise notice 'ok - seed is idempotent and searchable';
  -- IELTS practice: reading sets carry a passage, grading returns evidence and a band.
  if (select passage_id from public.exercises where slug = 'ib-reading-green-roofs') is null
    then raise exception 'SEED TEST FAILED: reading passage not linked'; end if;
  if (select listening_script_id from public.exercises where slug = 'ib-listening-sports-centre') is null
    then raise exception 'SEED TEST FAILED: listening script not linked'; end if;
  if public.f_band_estimate('reading', 40, 40) <> 9 or public.f_band_estimate('listening', 20, 40) <> 5.5
     or public.f_band_estimate('reading', 0, 12) <> 0 then raise exception 'BAND TEST FAILED'; end if;
  if not exists (
    select 1 from (select public.grade_exercise('ib-reading-green-roofs', '{"ib-r01-05":"a","ib-r01-10":" Soil "}') as r) x
    where r ->> 'skill' = 'reading' and (r ->> 'score')::numeric = 2 and (r ->> 'band')::numeric = 3 -- 2/12 ≈ 7/40
      and exists (select 1 from jsonb_array_elements(r -> 'results') e where e ->> 'key' = 'ib-r01-05' and e -> 'evidence' ->> 'ref' = 'A')
  ) then raise exception 'IELTS GRADING TEST FAILED'; end if;
  if (select (public.grade_exercise('ib-present-simple-continuous-quiz', '{}') ->> 'band')) is not null
    then raise exception 'IELTS GRADING TEST FAILED: band on a grammar quiz'; end if;
  raise notice 'ok - IELTS practice grading returns evidence and band';
end;
$$;
SQL
echo "All database tests passed."
