-- RLS checks. Each block raises an exception on failure.
\set ON_ERROR_STOP on
begin;

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-00000000000a', 'a@example.test', '{"display_name":"An"}'),
  ('00000000-0000-0000-0000-00000000000b', 'b@example.test', '{}'),
  ('00000000-0000-0000-0000-0000000000ed', 'ed@example.test', '{}');
update public.profiles set role = 'editor' where id = '00000000-0000-0000-0000-0000000000ed';

-- Seed a little content as the service role (bypasses RLS).
set local role service_role;
insert into public.lexical_items (id, type, headword, pos, meaning_vi, definition_en)
values ('10000000-0000-0000-0000-000000000001', 'word', 'environment', 'n', 'môi trường', 'the natural world');
insert into public.lessons (level_id, kind, slug, title_en, title_vi, summary, tags)
select id, 'grammar', 'present-simple', 'Present Simple', 'Thì hiện tại đơn', 'Thói quen và sự thật', '{grammar}'
from public.levels where code = 'g6';
insert into public.exercises (id, slug, level_id, kind, title)
select '20000000-0000-0000-0000-000000000001', 'ex-1', id, 'practice', 'Practice' from public.levels where code = 'g6';
insert into public.questions (id, key, exercise_id, position, type, stem, options, skill_tags) values
  ('30000000-0000-0000-0000-000000000001', 'q1', '20000000-0000-0000-0000-000000000001', 0, 'mcq', '{"text":"She ___ to school."}',
   '[{"id":"a","text":"goes"},{"id":"b","text":"go"}]', '{grammar.present_simple}'),
  ('30000000-0000-0000-0000-000000000002', 'q2', '20000000-0000-0000-0000-000000000001', 1, 'gap_fill', '{"text":"He ___ like tea."}',
   null, '{grammar.present_simple}');
insert into public.answer_keys (question_id, accepted, explanation_vi) values
  ('30000000-0000-0000-0000-000000000001', '{"kind":"choice","value":"a"}', 'Chủ ngữ số ít.'),
  ('30000000-0000-0000-0000-000000000002', '{"kind":"text","values":["doesn''t","does not"]}', 'Phủ định với he.');
insert into public.attempts (id, user_id, exercise_id, mode, raw_score)
values ('40000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000000a', '20000000-0000-0000-0000-000000000001', 'practice', 1);
insert into public.attempt_answers (attempt_id, question_id, is_correct)
values ('40000000-0000-0000-0000-000000000001', '30000000-0000-0000-0000-000000000001', true);
reset role;

create function pg_temp.expect(ok boolean, what text) returns void language plpgsql as $$
begin
  if not ok then raise exception 'RLS TEST FAILED: %', what; end if;
  raise notice 'ok - %', what;
end;
$$;
grant execute on function pg_temp.expect(boolean, text) to anon, authenticated;

-- 0. Signup trigger created profile and stats rows.
select pg_temp.expect((select count(*) from public.profiles) = 3, 'signup creates profiles');
select pg_temp.expect((select display_name from public.profiles where id = '00000000-0000-0000-0000-00000000000a') = 'An', 'display name copied from metadata');
select pg_temp.expect((select count(*) from public.user_stats) = 3, 'signup creates user_stats');

/* ------------------------------ Guest (anon) ------------------------------ */
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select pg_temp.expect((select count(*) from public.lexical_items) = 1, 'guest reads vocabulary');
select pg_temp.expect((select count(*) from public.levels) = 11, 'guest reads levels');
do $$ begin
  perform 1 from public.profiles;
  raise exception 'RLS TEST FAILED: guest read profiles';
exception when insufficient_privilege then raise notice 'ok - guest cannot read profiles';
end $$;
do $$ begin
  perform 1 from public.notebook_entries;
  raise exception 'RLS TEST FAILED: guest read notebooks';
exception when insufficient_privilege then raise notice 'ok - guest cannot read notebooks';
end $$;
select pg_temp.expect((select count(*) from public.questions) = 2, 'guest reads questions');
do $$ begin
  perform 1 from public.answer_keys;
  raise exception 'RLS TEST FAILED: guest read answer_keys';
exception when insufficient_privilege then raise notice 'ok - guest cannot read answer_keys';
end $$;
do $$ begin
  insert into public.lexical_items (type, headword, pos, meaning_vi) values ('word', 'hack', 'n', 'x');
  raise exception 'RLS TEST FAILED: guest wrote content';
exception when insufficient_privilege then raise notice 'ok - guest cannot write content';
end $$;
select pg_temp.expect((select count(*) from public.search_all('moi truong')) = 1, 'search without accents finds môi trường');
select pg_temp.expect((select title from public.search_all('enviroment') limit 1) = 'environment', 'search forgives a typo');
select pg_temp.expect((select kind from public.search_all('hien tai don') limit 1) = 'lesson', 'search finds a lesson in Vietnamese');
select pg_temp.expect((select count(*) from public.search_all('   ')) = 0, 'empty search returns nothing');
select pg_temp.expect(
  (select (r ->> 'score')::numeric = 2 and (r ->> 'saved')::boolean = false
   from (select public.grade_exercise('ex-1', '{"q1":"a","q2":"  Doesn’t. "}') as r) x),
  'guest gets graded, nothing saved, text answers normalised');
select pg_temp.expect(
  (select r -> 'results' -> 1 ->> 'answer' = 'doesn''t' and r -> 'results' -> 0 ->> 'explanation' = 'Chủ ngữ số ít.'
   from (select public.grade_exercise('ex-1', '{"q1":"b"}') as r) x),
  'result shows the right answer and explanation after submitting');
do $$ begin
  perform public.grade_exercise('no-such-exercise', '{}');
  raise exception 'RLS TEST FAILED: unknown exercise accepted';
exception when no_data_found then raise notice 'ok - unknown exercise is rejected';
end $$;
select pg_temp.expect((select count(*) from public.search_all('a'' or 1=1 --')) >= 0, 'search tolerates punctuation');
reset role;

/* -------------------------------- Learner A -------------------------------- */
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}', true);
select pg_temp.expect((select count(*) from public.profiles) = 1, 'A sees only own profile');
update public.profiles set display_name = 'An Nguyen', grade = 6, track = 'foundation' where id = '00000000-0000-0000-0000-00000000000a';
select pg_temp.expect((select grade from public.profiles) = 6, 'A updates own profile');
do $$ begin
  update public.profiles set role = 'admin' where id = '00000000-0000-0000-0000-00000000000a';
  raise exception 'RLS TEST FAILED: A promoted self';
exception when insufficient_privilege then raise notice 'ok - A cannot change own role';
end $$;
update public.profiles set display_name = 'hijack' where id = '00000000-0000-0000-0000-00000000000b';
insert into public.notebook_entries (custom_text, note) values ('take care of', 'phrasal verb');
insert into public.srs_cards (id, item_id) values ('50000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001');
insert into public.review_logs (card_id, rating, state_before) values ('50000000-0000-0000-0000-000000000001', 3, 0);
insert into public.writing_submissions (text) values ('My essay');
select pg_temp.expect((select count(*) from public.attempts) = 1, 'A reads own attempt');
select pg_temp.expect(
  (select (r ->> 'saved')::boolean and (r ->> 'score')::numeric = 1 from (select public.grade_exercise('ex-1', '{"q1":"a","q2":"do not"}', 95) as r) x),
  'A gets graded and the attempt is saved');
select pg_temp.expect((select count(*) from public.attempts where scaled_score = 5 and time_spent_s = 95) = 1, 'A attempt has score 5/10 and time');
select pg_temp.expect((select times_wrong from public.mistakes m join public.questions q on q.id = m.question_id where q.key = 'q2') = 1, 'wrong answer goes to the mistake notebook');
select public.grade_exercise('ex-1', '{"q1":"a","q2":"doesn''t"}');
select pg_temp.expect((select resolved_at is not null from public.mistakes) , 'answering right later resolves the mistake');
select pg_temp.expect((select count(*) from public.user_skill_stats) = 1, 'A reads own skill stats');
do $$ begin
  update public.user_stats set xp = 999999;
  raise exception 'RLS TEST FAILED: A edited XP';
exception when insufficient_privilege then raise notice 'ok - A cannot edit XP';
end $$;
do $$ begin
  insert into public.writing_submissions (text, feedback) values ('x', '{"band":9}');
  raise exception 'RLS TEST FAILED: A wrote own AI feedback';
exception when insufficient_privilege then raise notice 'ok - A cannot forge AI feedback';
end $$;
do $$ begin
  insert into public.notebook_entries (user_id, custom_text) values ('00000000-0000-0000-0000-00000000000b', 'spam');
  raise exception 'RLS TEST FAILED: A wrote into B notebook';
exception when insufficient_privilege then raise notice 'ok - A cannot write into B notebook';
end $$;
select pg_temp.expect((select count(*) from public.answer_keys) = 0, 'learner cannot read answer_keys');
reset role;

/* ------------------- Mushmallow Chinese progress (own rows) ------------------- */
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}', true);
insert into public.chinese_progress (user_id, data) values ('00000000-0000-0000-0000-00000000000a', '{"version":1}');
update public.chinese_progress set data = '{"version":1,"lastPath":"/hsk"}' where revision = 1;
select pg_temp.expect((select revision = 2 and data ->> 'lastPath' = '/hsk' from public.chinese_progress), 'A saves Chinese progress and the revision goes up');
do $$ begin
  update public.chinese_progress set data = '{}' where revision = 1;
  if found then raise exception 'RLS TEST FAILED: stale save accepted'; end if;
  raise notice 'ok - a save based on an old revision changes nothing';
end $$;
do $$ begin
  update public.chinese_progress set data = '[]';
  raise exception 'RLS TEST FAILED: Chinese progress accepted a list';
exception when check_violation then raise notice 'ok - Chinese progress must be an object';
end $$;
do $$ begin
  update public.chinese_progress set data = jsonb_build_object('x', repeat('a', 2000001));
  raise exception 'RLS TEST FAILED: huge Chinese progress accepted';
exception when check_violation then raise notice 'ok - Chinese progress has a size limit';
end $$;
do $$ begin
  update public.chinese_progress set revision = 1;
  raise exception 'RLS TEST FAILED: A set the revision';
exception when insufficient_privilege then raise notice 'ok - A cannot set the revision';
end $$;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000b","role":"authenticated"}', true);
select pg_temp.expect((select count(*) from public.chinese_progress) = 0, 'B cannot read A Chinese progress');
do $$ begin
  update public.chinese_progress set data = '{}' where user_id = '00000000-0000-0000-0000-00000000000a';
  if found then raise exception 'RLS TEST FAILED: B changed A Chinese progress'; end if;
  raise notice 'ok - B cannot change A Chinese progress';
end $$;
do $$ begin
  insert into public.chinese_progress (user_id, data) values ('00000000-0000-0000-0000-00000000000a', '{}');
  raise exception 'RLS TEST FAILED: B wrote A Chinese progress';
exception when insufficient_privilege then raise notice 'ok - B cannot insert for A';
end $$;
reset role;
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
do $$ begin
  perform 1 from public.chinese_progress;
  raise exception 'RLS TEST FAILED: guest read Chinese progress';
exception when insufficient_privilege then raise notice 'ok - guest cannot read Chinese progress';
end $$;
reset role;

/* -------------------------------- Learner B -------------------------------- */
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000b","role":"authenticated"}', true);
select pg_temp.expect((select display_name from public.profiles) is null, 'B profile untouched by A');
select pg_temp.expect((select count(*) from public.profiles) = 1, 'B sees only own profile');
select pg_temp.expect((select count(*) from public.notebook_entries) = 0, 'B cannot read A notebook');
select pg_temp.expect((select count(*) from public.srs_cards) = 0, 'B cannot read A flashcards');
select pg_temp.expect((select count(*) from public.review_logs) = 0, 'B cannot read A review logs');
select pg_temp.expect((select count(*) from public.writing_submissions) = 0, 'B cannot read A essays');
select pg_temp.expect((select count(*) from public.attempts) = 0, 'B cannot read A attempts');
select pg_temp.expect((select count(*) from public.mistakes) = 0, 'B cannot read A mistakes');
select pg_temp.expect((select count(*) from public.attempt_answers) = 0, 'B cannot read A answers');
select pg_temp.expect((select count(*) from public.user_skill_stats) = 0, 'B cannot read A skill stats');
select pg_temp.expect((select count(*) from public.user_stats) = 1, 'B sees only own stats');
delete from public.notebook_entries;
do $$ begin
  insert into public.review_logs (card_id, rating, state_before) values ('50000000-0000-0000-0000-000000000001', 1, 0);
  raise exception 'RLS TEST FAILED: B logged a review on A card';
exception when insufficient_privilege then raise notice 'ok - B cannot log reviews on A card';
end $$;
reset role;
select pg_temp.expect((select count(*) from public.notebook_entries) = 1, 'B delete did not touch A notebook');

/* --------------------------------- Editor --------------------------------- */
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000ed","role":"authenticated"}', true);
insert into public.lexical_items (type, headword, pos, meaning_vi) values ('word', 'pollution', 'n', 'sự ô nhiễm');
select pg_temp.expect((select count(*) from public.answer_keys) = 2, 'editor reads answer keys');
select pg_temp.expect((select count(*) from public.notebook_entries) = 0, 'editor cannot read learner notebooks');
reset role;

rollback;
