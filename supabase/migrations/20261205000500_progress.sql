-- Learner results, progress, spaced repetition, notebook and submissions.
-- Every row belongs to one user (user_id) and RLS keeps it private.

create table public.attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  test_id uuid references public.tests (id) on delete set null,
  exercise_id uuid references public.exercises (id) on delete set null,
  mode text not null check (mode in ('practice', 'exam')),
  started_at timestamptz not null default now(),
  submitted_at timestamptz,
  time_spent_s integer check (time_spent_s >= 0),
  raw_score numeric(6, 2),
  max_score numeric(6, 2),
  scaled_score numeric(4, 2),
  band_estimate numeric(2, 1),
  tag_breakdown jsonb
);

create table public.attempt_answers (
  attempt_id uuid not null references public.attempts (id) on delete cascade,
  question_id uuid not null references public.questions (id) on delete cascade,
  response jsonb,
  is_correct boolean,
  points numeric(4, 2),
  flagged boolean not null default false,
  primary key (attempt_id, question_id)
);

create table public.lesson_progress (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  lesson_id uuid not null references public.lessons (id) on delete cascade,
  status text not null default 'in_progress' check (status in ('not_started', 'in_progress', 'completed')),
  percent smallint not null default 0 check (percent between 0 and 100),
  time_spent_s integer not null default 0 check (time_spent_s >= 0),
  last_seen_at timestamptz not null default now(),
  primary key (user_id, lesson_id)
);

create table public.study_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  started_at timestamptz not null default now(),
  ended_at timestamptz,
  activity text not null,
  ref_id uuid,
  check (ended_at is null or ended_at >= started_at)
);

create table public.srs_cards (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  item_id uuid not null references public.lexical_items (id) on delete cascade,
  due timestamptz not null default now(),
  stability double precision not null default 0,
  difficulty double precision not null default 0,
  elapsed_days integer not null default 0,
  scheduled_days integer not null default 0,
  reps integer not null default 0,
  lapses integer not null default 0,
  state smallint not null default 0 check (state between 0 and 3), -- new, learning, review, relearning
  last_review timestamptz,
  unique (user_id, item_id)
);

create table public.review_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  card_id uuid not null references public.srs_cards (id) on delete cascade,
  rating smallint not null check (rating between 1 and 4), -- again, hard, good, easy
  reviewed_at timestamptz not null default now(),
  state_before smallint not null,
  elapsed_days integer not null default 0
);

create table public.notebook_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  item_id uuid references public.lexical_items (id) on delete cascade,
  custom_text text check (char_length(custom_text) <= 500),
  note text check (char_length(note) <= 2000),
  tags text[] not null default '{}',
  created_at timestamptz not null default now(),
  check (item_id is not null or custom_text is not null)
);
create unique index notebook_entries_item_unique on public.notebook_entries (user_id, item_id) where item_id is not null;

create table public.mistakes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  question_id uuid not null references public.questions (id) on delete cascade,
  attempt_id uuid references public.attempts (id) on delete set null,
  skill_tags text[] not null default '{}',
  wrong_response jsonb,
  times_wrong integer not null default 1,
  next_review_at timestamptz,
  resolved_at timestamptz,
  unique (user_id, question_id)
);

create table public.writing_submissions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  prompt_id uuid references public.prompts (id) on delete set null,
  text text not null check (char_length(text) <= 20000),
  word_count integer,
  time_spent_s integer,
  feedback jsonb,
  model text,
  revision_of uuid references public.writing_submissions (id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.speaking_submissions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  prompt_id uuid references public.prompts (id) on delete set null,
  audio_path text,
  transcript text,
  transcript_edited text,
  stt_provider text,
  feedback jsonb,
  pronunciation jsonb,
  created_at timestamptz not null default now()
);

create table public.game_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  game_type text not null,
  source text,
  score integer not null default 0,
  accuracy numeric(5, 2) check (accuracy between 0 and 100),
  xp_earned integer not null default 0,
  duration_s integer,
  created_at timestamptz not null default now()
);

create table public.daily_goals (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  date date not null default current_date,
  target_minutes smallint not null default 20,
  done_minutes smallint not null default 0,
  target_reviews smallint not null default 20,
  done_reviews smallint not null default 0,
  primary key (user_id, date)
);

create index attempts_user_idx on public.attempts (user_id, started_at desc);
create index study_sessions_user_idx on public.study_sessions (user_id, started_at desc);
create index srs_cards_due_idx on public.srs_cards (user_id, due);
create index review_logs_card_idx on public.review_logs (card_id, reviewed_at desc);
create index mistakes_user_idx on public.mistakes (user_id, next_review_at);
create index notebook_user_idx on public.notebook_entries (user_id, created_at desc);
create index writing_user_idx on public.writing_submissions (user_id, created_at desc);
create index speaking_user_idx on public.speaking_submissions (user_id, created_at desc);
create index game_sessions_user_idx on public.game_sessions (user_id, created_at desc);

-- Accuracy per skill tag, from the learner's own graded answers.
-- security_invoker makes the view obey the caller's RLS.
create view public.user_skill_stats
with (security_invoker = true)
as
select
  a.user_id,
  tag as skill_tag,
  count(*) as answered,
  count(*) filter (where aa.is_correct) as correct,
  round(100.0 * count(*) filter (where aa.is_correct) / nullif(count(*), 0), 1) as accuracy
from public.attempt_answers aa
join public.attempts a on a.id = aa.attempt_id
join public.questions q on q.id = aa.question_id
cross join lateral unnest(q.skill_tags) as tag
where aa.is_correct is not null
group by a.user_id, tag;
