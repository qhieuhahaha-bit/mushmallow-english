-- Row Level Security and table privileges.
--
-- Rules:
--  * Learning content is public to read (guests may browse). Only editors and
--    admins may write it; the seed script uses the service role.
--  * answer_keys: no browser access at all. Grading runs on the server.
--  * Learner data: each person sees only their own rows. Rows that hold
--    computed results (scores, XP, AI usage, AI feedback) are written by the
--    server only, so a learner cannot award themselves points.

-- Start from nothing, then grant exactly what is needed.
revoke all on all tables in schema public from anon, authenticated;
revoke all on all functions in schema public from anon, authenticated, public;

grant usage on schema public to anon, authenticated;
grant execute on function public.f_unaccent(text) to anon, authenticated;
grant execute on function public.f_join(text[]) to anon, authenticated;
grant execute on function public.is_editor() to anon, authenticated;
grant execute on function public.current_role_is(public.user_role[]) to anon, authenticated;

alter table public.profiles enable row level security;
alter table public.user_stats enable row level security;
alter table public.ai_usage enable row level security;
alter table public.programs enable row level security;
alter table public.levels enable row level security;
alter table public.topics enable row level security;
alter table public.level_topics enable row level security;
alter table public.lessons enable row level security;
alter table public.lexical_items enable row level security;
alter table public.lexical_examples enable row level security;
alter table public.lexical_relations enable row level security;
alter table public.topic_items enable row level security;
alter table public.word_families enable row level security;
alter table public.word_family_members enable row level security;
alter table public.media_assets enable row level security;
alter table public.passages enable row level security;
alter table public.listening_scripts enable row level security;
alter table public.prompts enable row level security;
alter table public.sample_answers enable row level security;
alter table public.content_meta enable row level security;
alter table public.sources enable row level security;
alter table public.content_sources enable row level security;
alter table public.content_reports enable row level security;
alter table public.exercises enable row level security;
alter table public.tests enable row level security;
alter table public.test_sections enable row level security;
alter table public.questions enable row level security;
alter table public.answer_keys enable row level security;
alter table public.attempts enable row level security;
alter table public.attempt_answers enable row level security;
alter table public.lesson_progress enable row level security;
alter table public.study_sessions enable row level security;
alter table public.srs_cards enable row level security;
alter table public.review_logs enable row level security;
alter table public.notebook_entries enable row level security;
alter table public.mistakes enable row level security;
alter table public.writing_submissions enable row level security;
alter table public.speaking_submissions enable row level security;
alter table public.game_sessions enable row level security;
alter table public.daily_goals enable row level security;

/* ------------------------------ Public content ------------------------------ */

do $$
declare
  t text;
begin
  foreach t in array array[
    'programs', 'levels', 'topics', 'level_topics', 'lessons', 'lexical_items', 'lexical_examples',
    'lexical_relations', 'topic_items', 'word_families', 'word_family_members', 'media_assets',
    'passages', 'listening_scripts', 'prompts', 'sample_answers', 'content_meta', 'sources',
    'content_sources', 'exercises', 'tests', 'test_sections', 'questions'
  ]
  loop
    execute format('grant select on public.%I to anon, authenticated', t);
    execute format('grant insert, update, delete on public.%I to authenticated', t);
    execute format('create policy %I on public.%I for select to anon, authenticated using (true)', t || '_read', t);
    execute format(
      'create policy %I on public.%I for all to authenticated using ((select public.is_editor())) with check ((select public.is_editor()))',
      t || '_editor_write', t
    );
  end loop;
end;
$$;

-- answer_keys: editors only (no anon / learner access).
grant select, insert, update, delete on public.answer_keys to authenticated;
create policy answer_keys_editor on public.answer_keys for all to authenticated
  using ((select public.is_editor())) with check ((select public.is_editor()));

-- Content reports: a learner files and reads their own; editors see all.
grant select, insert on public.content_reports to authenticated;
grant update (status) on public.content_reports to authenticated;
create policy content_reports_insert on public.content_reports for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy content_reports_read on public.content_reports for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_editor()));
create policy content_reports_triage on public.content_reports for update to authenticated
  using ((select public.is_editor())) with check ((select public.is_editor()));

/* -------------------------------- Profiles -------------------------------- */

grant select on public.profiles to authenticated;
-- Learners may change these columns only; role is never writable by them.
grant update (display_name, track, grade, target_band, ielts_level, daily_goal_minutes, ui_prefs, onboarded_at)
  on public.profiles to authenticated;
create policy profiles_read_own on public.profiles for select to authenticated
  using (id = (select auth.uid()) or (select public.current_role_is(array['admin']::public.user_role[])));
create policy profiles_update_own on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

/* ------------------------ Learner data: read-only ------------------------ */
-- Server-computed rows. Learners can read their own; writes use the service role.

grant select on public.user_stats, public.ai_usage, public.attempts, public.mistakes to authenticated;
create policy user_stats_own on public.user_stats for select to authenticated using (user_id = (select auth.uid()));
create policy ai_usage_own on public.ai_usage for select to authenticated using (user_id = (select auth.uid()));
create policy attempts_own on public.attempts for select to authenticated using (user_id = (select auth.uid()));
create policy mistakes_own on public.mistakes for select to authenticated using (user_id = (select auth.uid()));

grant select on public.attempt_answers to authenticated;
create policy attempt_answers_own on public.attempt_answers for select to authenticated
  using (exists (select 1 from public.attempts a where a.id = attempt_id and a.user_id = (select auth.uid())));

-- Mistakes: a learner may mark one as resolved / reschedule it.
grant update (next_review_at, resolved_at) on public.mistakes to authenticated;
create policy mistakes_update_own on public.mistakes for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- Submissions: a learner sends text / audio; the server writes feedback.
grant select, insert, delete on public.writing_submissions, public.speaking_submissions to authenticated;
grant update (transcript_edited) on public.speaking_submissions to authenticated;
create policy writing_own_read on public.writing_submissions for select to authenticated using (user_id = (select auth.uid()));
create policy writing_own_insert on public.writing_submissions for insert to authenticated
  with check (user_id = (select auth.uid()) and feedback is null and model is null);
create policy writing_own_delete on public.writing_submissions for delete to authenticated using (user_id = (select auth.uid()));
create policy speaking_own_read on public.speaking_submissions for select to authenticated using (user_id = (select auth.uid()));
create policy speaking_own_insert on public.speaking_submissions for insert to authenticated
  with check (user_id = (select auth.uid()) and feedback is null and pronunciation is null);
create policy speaking_own_update on public.speaking_submissions for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy speaking_own_delete on public.speaking_submissions for delete to authenticated using (user_id = (select auth.uid()));

/* ---------------------- Learner data: fully owned ---------------------- */

do $$
declare
  t text;
begin
  foreach t in array array[
    'lesson_progress', 'study_sessions', 'srs_cards', 'review_logs', 'notebook_entries', 'daily_goals'
  ]
  loop
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format(
      'create policy %I on public.%I for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()))',
      t || '_own', t
    );
  end loop;
end;
$$;

-- A review log must point at the learner's own card.
create policy review_logs_card_owner on public.review_logs as restrictive for insert to authenticated
  with check (exists (select 1 from public.srs_cards c where c.id = card_id and c.user_id = (select auth.uid())));

-- Game sessions: insert and read own; XP is credited by the server.
grant select, insert on public.game_sessions to authenticated;
create policy game_sessions_read on public.game_sessions for select to authenticated using (user_id = (select auth.uid()));
create policy game_sessions_insert on public.game_sessions for insert to authenticated
  with check (user_id = (select auth.uid()) and xp_earned = 0);

grant select on public.user_skill_stats to authenticated;
