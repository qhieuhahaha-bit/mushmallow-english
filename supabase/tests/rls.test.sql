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
-- The 90-day programme.
select public.log_roadmap_day(1, 60, 'grammar');
select public.log_roadmap_day(1, 30, 'quiz');
select public.log_roadmap_day(1, 0, 'quiz', false);
select public.log_roadmap_day(1, 99999, null, true, true);
select pg_temp.expect(
  (select done_steps = '{grammar}' and time_spent_s = 990 and completed_at is not null from public.roadmap_days where day = 1),
  'roadmap day keeps steps, adds capped time and closes');
select public.log_roadmap_day(1, 10);
select pg_temp.expect((select completed_at is not null and time_spent_s = 1000 from public.roadmap_days), 'more study time does not reopen a day');
select pg_temp.expect(
  (select count(*) = 1 and sum(extract(epoch from ended_at - started_at)) = 1000 from public.study_sessions where activity = 'roadmap'),
  'roadmap study time is one session of active seconds');
do $$ begin
  perform public.log_roadmap_day(91);
  raise exception 'RLS TEST FAILED: day 91 accepted';
exception when check_violation then raise notice 'ok - only days 1 to 90';
end $$;
do $$ begin
  insert into public.roadmap_days (user_id, day) values ('00000000-0000-0000-0000-00000000000b', 1);
  raise exception 'RLS TEST FAILED: A wrote B roadmap';
exception when insufficient_privilege then raise notice 'ok - A cannot write B roadmap';
end $$;
-- Speaking Studio: the learner stores the answer, only the server functions add marking.
insert into public.speaking_submissions (id, transcript, transcript_edited, mode, duration_s, audio_path)
values ('60000000-0000-0000-0000-000000000001', 'i like tea', 'I like tea.', 'practice', 20, '00000000-0000-0000-0000-00000000000a/x.webm');
do $$ begin
  insert into public.speaking_submissions (transcript, corrected_transcript) values ('x', 'y');
  raise exception 'RLS TEST FAILED: learner wrote a correction';
exception when insufficient_privilege then raise notice 'ok - learner cannot write AI corrections';
end $$;
do $$ begin
  insert into public.speaking_submissions (transcript, audio_path) values ('x', '00000000-0000-0000-0000-00000000000b/x.webm');
  raise exception 'RLS TEST FAILED: audio path of another learner';
exception when insufficient_privilege then raise notice 'ok - audio path must be in own folder';
end $$;
select pg_temp.expect(public.save_speaking_result('60000000-0000-0000-0000-000000000001', '{"overall":5.5}', 'I like tea.'), 'marking is saved on own answer');
select pg_temp.expect((select transcript = 'i like tea' and transcript_edited = 'I like tea.' and corrected_transcript = 'I like tea.'
  from public.speaking_submissions where id = '60000000-0000-0000-0000-000000000001'), 'original, sent and corrected transcripts stay separate');
insert into storage.objects (bucket_id, name) values ('speaking-audio', '00000000-0000-0000-0000-00000000000a/x.webm');
do $$ begin
  insert into storage.objects (bucket_id, name) values ('speaking-audio', '00000000-0000-0000-0000-00000000000b/x.webm');
  raise exception 'RLS TEST FAILED: A uploaded into B folder';
exception when insufficient_privilege then raise notice 'ok - A cannot upload into B folder';
end $$;
select pg_temp.expect((public.use_ai_quota('speech', 1) ->> 'allowed')::boolean, 'speech quota is available');
select pg_temp.expect(not (public.use_ai_quota('speech', 1) ->> 'allowed')::boolean, 'speech quota has a limit');
insert into public.notebook_entries (custom_text, note, category, due) values ('I am agree', 'I agree', 'mistake', now());
select pg_temp.expect(
  (select sum(speaking) = 1 and avg(speaking_band) = 5.5 and sum(seconds) = 1000 from public.learning_days(current_date - 1)),
  'daily totals come from the learner''s own rows');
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
select pg_temp.expect((select count(*) from public.roadmap_days) = 0, 'B cannot read A roadmap');
select pg_temp.expect((select count(*) from public.speaking_submissions) = 0, 'B cannot read A speaking');
select pg_temp.expect((select count(*) from storage.objects) = 0, 'B cannot read A recordings');
select pg_temp.expect(not public.save_speaking_result('60000000-0000-0000-0000-000000000001', '{"overall":9}'), 'B cannot mark A answer');
select pg_temp.expect((select count(*) from public.learning_days(current_date - 30)) = 0, 'B has no totals from A');
delete from public.notebook_entries;
do $$ begin
  insert into public.review_logs (card_id, rating, state_before) values ('50000000-0000-0000-0000-000000000001', 1, 0);
  raise exception 'RLS TEST FAILED: B logged a review on A card';
exception when insufficient_privilege then raise notice 'ok - B cannot log reviews on A card';
end $$;
reset role;
select pg_temp.expect((select count(*) from public.notebook_entries) = 2, 'B delete did not touch A notebook');

/* --------------------------------- Editor --------------------------------- */
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000ed","role":"authenticated"}', true);
insert into public.lexical_items (type, headword, pos, meaning_vi) values ('word', 'pollution', 'n', 'sự ô nhiễm');
select pg_temp.expect((select count(*) from public.answer_keys) = 2, 'editor reads answer keys');
select pg_temp.expect((select count(*) from public.notebook_entries) = 0, 'editor cannot read learner notebooks');
reset role;

rollback;
