-- Exercises, tests, questions and their answer keys.
-- Answer keys live in a separate table that browsers can never read:
-- grading happens on the server.

create table public.exercises (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  lesson_id uuid references public.lessons (id) on delete cascade,
  level_id smallint references public.levels (id) on delete cascade,
  kind text not null check (kind in ('practice', 'lesson_quiz', 'placement')),
  title text not null,
  instructions text,
  position smallint not null default 0,
  check (lesson_id is not null or level_id is not null)
);

create table public.tests (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  program_id smallint not null references public.programs (id) on delete cascade,
  level_id smallint references public.levels (id) on delete set null,
  test_type text not null check (test_type in (
    'midterm_1', 'final_1', 'midterm_2', 'final_2', 'comprehensive',
    'ielts_listening', 'ielts_reading', 'ielts_writing', 'ielts_speaking', 'ielts_mock'
  )),
  title text not null,
  duration_min smallint not null check (duration_min > 0),
  blueprint jsonb not null default '{}'::jsonb,
  scoring text not null check (scoring in ('scale_10', 'band'))
);

create table public.test_sections (
  id uuid primary key default gen_random_uuid(),
  test_id uuid not null references public.tests (id) on delete cascade,
  position smallint not null default 0,
  title text not null,
  skill text,
  passage_id uuid references public.passages (id) on delete set null,
  listening_script_id uuid references public.listening_scripts (id) on delete set null,
  prompt_id uuid references public.prompts (id) on delete set null,
  instructions text,
  unique (test_id, position)
);

create table public.questions (
  id uuid primary key default gen_random_uuid(),
  key text not null unique, -- stable id from content JSON
  exercise_id uuid references public.exercises (id) on delete cascade,
  section_id uuid references public.test_sections (id) on delete cascade,
  position smallint not null default 0,
  group_label text,
  type text not null check (type in (
    'mcq', 'multi_select', 'gap_fill', 'tfng', 'ynng', 'matching_headings', 'matching_info',
    'matching_features', 'sentence_completion', 'summary_completion', 'short_answer',
    'form_completion', 'map_labelling', 'word_form', 'sentence_transformation', 'sentence_order',
    'odd_pronunciation', 'odd_stress', 'error_identification'
  )),
  stem jsonb not null,
  options jsonb,
  points numeric(4, 2) not null default 1 check (points > 0),
  difficulty smallint check (difficulty between 1 and 4),
  skill_tags text[] not null default '{}',
  check ((exercise_id is not null) <> (section_id is not null))
);

create table public.answer_keys (
  question_id uuid primary key references public.questions (id) on delete cascade,
  accepted jsonb not null,
  explanation_vi text not null,
  explanation_en text,
  evidence jsonb,
  trap_note_vi text
);

create index questions_exercise_idx on public.questions (exercise_id, position);
create index questions_section_idx on public.questions (section_id, position);
create index exercises_lesson_idx on public.exercises (lesson_id);
