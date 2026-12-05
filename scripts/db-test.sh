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
  if (select count(*) from public.content_meta where review_status = 'ai_draft') < 2 then raise exception 'SEED TEST FAILED: provenance missing'; end if;
  if not exists (select 1 from public.search_all('moi truong') where title = 'environment') then raise exception 'SEED TEST FAILED: search'; end if;
  if not exists (select 1 from public.search_all('hien tai don') where kind = 'lesson') then raise exception 'SEED TEST FAILED: lesson search'; end if;
  raise notice 'ok - seed is idempotent and searchable';
end;
$$;
SQL
echo "All database tests passed."
