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
    select 1 from (select public.grade_exercise('ib-reading-green-roofs', '{"ib-r01h-05":"a","ib-r01h-09":" Roots "}') as r) x
    where r ->> 'skill' = 'reading' and (r ->> 'score')::numeric = 2 and (r ->> 'band')::numeric = 3 -- 2/13 ≈ 6/40
      and exists (select 1 from jsonb_array_elements(r -> 'results') e where e ->> 'key' = 'ib-r01h-05' and e -> 'evidence' ->> 'ref' = 'A')
  ) then raise exception 'IELTS GRADING TEST FAILED'; end if;
  if (select (public.grade_exercise('ib-present-simple-continuous-quiz', '{}') ->> 'band')) is not null
    then raise exception 'IELTS GRADING TEST FAILED: band on a grammar quiz'; end if;
  -- A school reading text: evidence, but no IELTS band.
  if (select r ->> 'band' is not null or r ->> 'skill' is not null or (r ->> 'max')::numeric <> 7
        or r -> 'results' -> 0 -> 'evidence' ->> 'ref' <> 'A'
      from (select public.grade_exercise('g6-u01-reading', '{}') as r) x)
    then raise exception 'GRADING TEST FAILED: band on a school reading text'; end if;
  raise notice 'ok - IELTS practice grading returns evidence and band';
  -- Test Center: whole tests graded as one attempt.
  if (select count(*) from public.tests) < 7 or (select scoring from public.tests where slug = 'g6-midterm-1') <> 'scale_10'
     or (select jsonb_array_length(blueprint -> 'parts') from public.tests where slug = 'ib-listening-test-1') <> 4
    then raise exception 'SEED TEST FAILED: tests not seeded'; end if;
  if not exists (
    select 1 from (select public.grade_test('g6-midterm-1', '{"g6-gk1-01":"a","g6-gk1-05":"b","g6-gk1-06":"a"}') as r) x
    where (r ->> 'score')::numeric = 2 and (r ->> 'max')::numeric = 50 and r ->> 'band' is null
      and (r ->> 'saved')::boolean = false and jsonb_array_length(r -> 'results') = 50
      and (r -> 'tags' -> 'grammar.present_simple' ->> 'correct')::int = 1
  ) then raise exception 'TEST GRADING FAILED: school test'; end if;
  if not exists (
    select 1 from (select public.grade_test('ib-listening-test-1', '{}') as r) x
    where (r ->> 'max')::numeric = 40 and r ->> 'skill' = 'listening' and (r -> 'bands' ->> 'listening') is not null
  ) then raise exception 'TEST GRADING FAILED: IELTS band'; end if;
  begin
    perform public.grade_test('no-such-test', '{}');
    raise exception 'TEST GRADING FAILED: unknown test accepted';
  exception when no_data_found then null;
  end;
  -- A signed-in learner: one attempt with flags, answers and mistakes saved.
  insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000000c1', 'c1@example.test');
  perform set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}', true);
  if not (select (public.grade_test('g6-midterm-1', '{"g6-gk1-01":"a","g6-gk1-02":"b"}', 600, '{g6-gk1-02}') ->> 'saved')::boolean)
    then raise exception 'TEST GRADING FAILED: attempt not saved'; end if;
  if (select count(*) from public.attempts a join public.tests t on t.id = a.test_id
      where t.slug = 'g6-midterm-1' and a.mode = 'exam' and a.time_spent_s = 600 and a.tag_breakdown ? 'pron.sound'
        and a.scaled_score = 0.2) <> 1
    or (select count(*) from public.attempt_answers where flagged) <> 1
    or (select count(*) from public.attempt_answers aa join public.attempts a on a.id = aa.attempt_id
        where a.user_id = '00000000-0000-0000-0000-0000000000c1') <> 50
    or (select count(*) from public.mistakes where user_id = '00000000-0000-0000-0000-0000000000c1') <> 1
    then raise exception 'TEST GRADING FAILED: saved attempt is wrong'; end if;
  perform set_config('request.jwt.claims', '{}', true);
  raise notice 'ok - whole tests graded as one attempt with tags, flags and mistakes';
  -- Learning Games: XP is computed by the server, capped, and credited to user_stats.
  if (public.finish_game('word-matching', 'g6', 8, 10, 60) ->> 'saved')::boolean
     or (public.finish_game('word-matching', 'g6', 5, 5) ->> 'xp')::int <> 15
     or (public.finish_game('word-matching', 'g6', 999, 10) ->> 'xp')::int <> 25
    then raise exception 'GAME TEST FAILED: guest result'; end if;
  begin
    perform public.finish_game('no-such-game', 'g6', 1, 1);
    raise exception 'GAME TEST FAILED: unknown game accepted';
  exception when no_data_found then null;
  end;
  insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000000d1', 'd1@example.test');
  perform set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000d1","role":"authenticated"}', true);
  if (public.finish_game('multiple-choice', 'g6', 7, 10, 90) ->> 'xp')::int <> 14 then raise exception 'GAME TEST FAILED: xp'; end if;
  if (select xp from public.user_stats where user_id = '00000000-0000-0000-0000-0000000000d1') <> 14
     or (select streak_current from public.user_stats where user_id = '00000000-0000-0000-0000-0000000000d1') <> 1
     or (select count(*) from public.game_sessions where user_id = '00000000-0000-0000-0000-0000000000d1' and xp_earned = 14 and accuracy = 70) <> 1
    then raise exception 'GAME TEST FAILED: XP not credited'; end if;
  -- A second game the same day keeps the streak at 1; the daily cap stops XP at 400.
  perform public.finish_game('multiple-choice', 'g6', 5, 5);
  if (select streak_current from public.user_stats where user_id = '00000000-0000-0000-0000-0000000000d1') <> 1
    then raise exception 'GAME TEST FAILED: streak counted twice in a day'; end if;
  for i in 1..30 loop perform public.finish_game('vocabulary-race', 'g6', 30, 30); end loop;
  if (select xp from public.user_stats where user_id = '00000000-0000-0000-0000-0000000000d1') <> 400
     or (select level from public.user_stats where user_id = '00000000-0000-0000-0000-0000000000d1') <> 5
    then raise exception 'GAME TEST FAILED: daily cap or level'; end if;
  perform set_config('request.jwt.claims', '{}', true);
  raise notice 'ok - games credit XP, level and streak with caps';
  -- AI feedback: quota, refund, and saving a submission with its marking.
  insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000000f1', 'f1@example.test');
  perform set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000f1","role":"authenticated"}', true);
  if not (public.use_ai_quota('writing', 2) ->> 'allowed')::boolean then raise exception 'AI TEST FAILED: first slot'; end if;
  if not (public.use_ai_quota('writing', 2) ->> 'allowed')::boolean then raise exception 'AI TEST FAILED: second slot'; end if;
  if (public.use_ai_quota('writing', 2) ->> 'allowed')::boolean then raise exception 'AI TEST FAILED: limit not enforced'; end if;
  perform public.refund_ai_quota('writing');
  if not (public.use_ai_quota('writing', 2) ->> 'allowed')::boolean then raise exception 'AI TEST FAILED: refund'; end if;
  if (public.use_ai_quota('speaking', 1) ->> 'allowed')::boolean is not true then raise exception 'AI TEST FAILED: features are separate'; end if;
  perform public.add_ai_tokens('writing', 1200, 800);
  if (select input_tokens + output_tokens from public.ai_usage where feature = 'writing' and user_id = '00000000-0000-0000-0000-0000000000f1') <> 2000
    then raise exception 'AI TEST FAILED: tokens'; end if;
  if public.save_writing_submission('ib-wp-t2-homework', 'I think homework is good for students.', '{"overall":4}', 'test-model', 600) is null
    then raise exception 'AI TEST FAILED: save writing'; end if;
  if (select word_count from public.writing_submissions where user_id = '00000000-0000-0000-0000-0000000000f1') <> 7
     or (select prompt_id from public.writing_submissions where user_id = '00000000-0000-0000-0000-0000000000f1') is null
    then raise exception 'AI TEST FAILED: writing row'; end if;
  perform public.save_speaking_submission('no-such-prompt', 'I live in Hanoi.', '{"overall":4}');
  if (select count(*) from public.speaking_submissions where user_id = '00000000-0000-0000-0000-0000000000f1' and prompt_id is null) <> 1
    then raise exception 'AI TEST FAILED: speaking row'; end if;
  perform set_config('request.jwt.claims', '{}', true);
  begin
    perform public.use_ai_quota('writing', 5);
    raise exception 'AI TEST FAILED: guest allowed';
  exception when sqlstate '28000' then null;
  end;
  raise notice 'ok - AI quota, refund and submissions';
  -- Mistake notebook: a wrong answer is saved, two correct reviews close it, a wrong one reopens it.
  insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000000a1', 'a1@example.test');
  perform set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', true);
  perform public.grade_exercise('ib-reading-green-roofs', '{"ib-r01h-09":"wrong"}');
  if (select count(*) from public.mistakes where user_id = '00000000-0000-0000-0000-0000000000a1' and resolved_at is null) <> 1
    then raise exception 'MISTAKE TEST FAILED: not saved'; end if;
  if (public.review_mistake('ib-r01h-09', 'nope') ->> 'correct')::boolean
    then raise exception 'MISTAKE TEST FAILED: wrong accepted'; end if;
  if (select times_wrong from public.mistakes where user_id = '00000000-0000-0000-0000-0000000000a1') <> 2
    then raise exception 'MISTAKE TEST FAILED: wrong review'; end if;
  if not (public.review_mistake('ib-r01h-09', ' Roots ') ->> 'correct')::boolean
    then raise exception 'MISTAKE TEST FAILED: correct rejected'; end if;
  if (select streak from public.mistakes where user_id = '00000000-0000-0000-0000-0000000000a1') <> 1
    or (select resolved_at from public.mistakes where user_id = '00000000-0000-0000-0000-0000000000a1') is not null
    or (select next_review_at from public.mistakes where user_id = '00000000-0000-0000-0000-0000000000a1') < now() + interval '2 days'
    then raise exception 'MISTAKE TEST FAILED: first correct'; end if;
  if (public.review_mistake('ib-r01h-09', 'roots') ->> 'resolved')::boolean is not true
    then raise exception 'MISTAKE TEST FAILED: resolved flag'; end if;
  if (select resolved_at from public.mistakes where user_id = '00000000-0000-0000-0000-0000000000a1') is null
    then raise exception 'MISTAKE TEST FAILED: not resolved'; end if;
  perform public.grade_exercise('ib-reading-green-roofs', '{"ib-r01h-09":"wrong"}');
  if (select resolved_at is not null or streak <> 0 from public.mistakes where user_id = '00000000-0000-0000-0000-0000000000a1')
    then raise exception 'MISTAKE TEST FAILED: not reopened'; end if;
  perform set_config('request.jwt.claims', '{}', true);
  begin
    perform public.review_mistake('ib-r01h-09', 'roots');
    raise exception 'MISTAKE TEST FAILED: guest allowed';
  exception when sqlstate '28000' then null;
  end;
  raise notice 'ok - mistake review schedule';
  -- "Choose TWO letters" (answers b and d): one mark per correct letter, in any
  -- order, and the same letter never earns two marks.
  if (select array_agg((public.grade_exercise('ib-listening-test-3-part-2', t.r::jsonb) ->> 'score')::numeric::int order by t.n) from (values
        (1, '{"t3l-ib-l2-01":"b","t3l-ib-l2-02":"d"}'), (2, '{"t3l-ib-l2-01":"d","t3l-ib-l2-02":"b"}'),
        (3, '{"t3l-ib-l2-01":"b","t3l-ib-l2-02":"b"}'), (4, '{"t3l-ib-l2-01":"a","t3l-ib-l2-02":"d"}'),
        (5, '{"t3l-ib-l2-02":"d"}'), (6, '{"t3l-ib-l2-05":"b"}'), (7, '{}')) t(n, r)) <> '{2,2,1,1,1,1,0}'::int[]
    then raise exception 'MULTI SELECT TEST FAILED: marks'; end if;
  if (select r -> 'results' -> 0 ->> 'answer' from (select public.grade_test('ib-listening-test-3', '{}') r) x) <> 'Barton'
    or (select e ->> 'answer' from jsonb_array_elements(public.grade_exercise('ib-listening-test-3-part-2', '{}') -> 'results') e
        where e ->> 'key' = 't3l-ib-l2-02') <> 'lights along the paths / more trees'
    then raise exception 'MULTI SELECT TEST FAILED: answer text'; end if;
  perform set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}', true);
  perform public.grade_test('ib-listening-test-3', '{"t3l-ib-l2-01":"d","t3l-ib-l2-02":"a"}');
  if (public.review_mistake('t3l-ib-l2-02', 'c') ->> 'correct')::boolean
    or not (public.review_mistake('t3l-ib-l2-02', 'b') ->> 'correct')::boolean
    then raise exception 'MULTI SELECT TEST FAILED: mistake review'; end if;
  perform set_config('request.jwt.claims', '{}', true);
  raise notice 'ok - choose TWO letters';
end;
$$;
SQL
echo "All database tests passed."
