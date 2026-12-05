-- Learning content: programs, levels, topics, lessons, vocabulary, media,
-- passages, prompts. Every table has a stable natural key (slug/code) so the
-- seed script can upsert idempotently from content/*.json.

create table public.programs (
  id smallint generated always as identity primary key,
  code public.program_code not null unique,
  title_en text not null,
  title_vi text not null
);

create table public.levels (
  id smallint generated always as identity primary key,
  program_id smallint not null references public.programs (id) on delete cascade,
  code text not null unique, -- g6 … g12, beginner … advanced
  title_en text not null,
  title_vi text not null,
  band_min numeric(2, 1),
  band_max numeric(2, 1),
  position smallint not null default 0
);

create table public.topics (
  id uuid primary key default gen_random_uuid(),
  program_id smallint not null references public.programs (id) on delete cascade,
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  title_en text not null,
  title_vi text not null,
  textbook_ref text,
  position smallint not null default 0,
  search_doc tsvector generated always as (
    to_tsvector('simple', public.f_unaccent(coalesce(title_en, '') || ' ' || coalesce(title_vi, '')))
  ) stored
);

create table public.level_topics (
  level_id smallint not null references public.levels (id) on delete cascade,
  topic_id uuid not null references public.topics (id) on delete cascade,
  position smallint not null default 0,
  primary key (level_id, topic_id)
);

create table public.lessons (
  id uuid primary key default gen_random_uuid(),
  level_id smallint not null references public.levels (id) on delete cascade,
  topic_id uuid references public.topics (id) on delete set null,
  kind text not null check (kind in (
    'ipa', 'grammar', 'stress_rule', 'vocabulary', 'collocation', 'phrasal_verb', 'word_family',
    'writing_guide', 'speaking_guide', 'reading_skill', 'listening_skill'
  )),
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  title_en text not null,
  title_vi text not null,
  summary text,
  body jsonb not null default '[]'::jsonb check (jsonb_typeof(body) = 'array'),
  position smallint not null default 0,
  est_minutes smallint,
  tags text[] not null default '{}',
  search_doc tsvector generated always as (
    setweight(to_tsvector('simple', public.f_unaccent(coalesce(title_en, '') || ' ' || coalesce(title_vi, ''))), 'A')
    || setweight(to_tsvector('simple', public.f_unaccent(coalesce(summary, ''))), 'B')
    || setweight(to_tsvector('simple', public.f_unaccent(public.f_join(tags))), 'B')
  ) stored,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger lessons_touch before update on public.lessons
  for each row execute function public.touch_updated_at();

create table public.lexical_items (
  id uuid primary key default gen_random_uuid(),
  type text not null check (type in ('word', 'collocation', 'phrasal_verb', 'idiom')),
  headword text not null,
  pos text not null,
  ipa_uk text,
  ipa_us text,
  meaning_vi text not null,
  definition_en text,
  usage_vi text,
  register text,
  cefr text check (cefr in ('A1', 'A2', 'B1', 'B2', 'C1', 'C2')),
  collocations text[] not null default '{}',
  common_mistakes jsonb not null default '[]'::jsonb,
  audio_path text,
  search_doc tsvector generated always as (
    setweight(to_tsvector('simple', public.f_unaccent(headword)), 'A')
    || setweight(to_tsvector('simple', public.f_unaccent(meaning_vi)), 'A')
    || setweight(to_tsvector('simple', public.f_unaccent(coalesce(definition_en, ''))), 'C')
    || setweight(to_tsvector('simple', public.f_unaccent(public.f_join(collocations))), 'C')
  ) stored,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (type, headword, pos)
);
create trigger lexical_items_touch before update on public.lexical_items
  for each row execute function public.touch_updated_at();

create table public.lexical_examples (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null references public.lexical_items (id) on delete cascade,
  en text not null,
  vi text not null,
  analysis_vi text,
  position smallint not null default 0
);

create table public.lexical_relations (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null references public.lexical_items (id) on delete cascade,
  relation text not null check (relation in ('synonym', 'near_synonym', 'antonym')),
  target_item_id uuid references public.lexical_items (id) on delete set null,
  target_text text,
  note_vi text,
  check (target_item_id is not null or target_text is not null)
);

create table public.topic_items (
  topic_id uuid not null references public.topics (id) on delete cascade,
  item_id uuid not null references public.lexical_items (id) on delete cascade,
  level_id smallint not null references public.levels (id) on delete cascade,
  "group" text not null check ("group" in ('vocabulary', 'collocation', 'phrasal_verb', 'idiom')),
  position smallint not null default 0,
  primary key (topic_id, item_id, level_id)
);

create table public.word_families (
  id uuid primary key default gen_random_uuid(),
  root text not null unique,
  level_id smallint references public.levels (id) on delete set null
);

create table public.word_family_members (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.word_families (id) on delete cascade,
  item_id uuid references public.lexical_items (id) on delete set null,
  form text not null,
  pos text not null,
  ipa text,
  meaning_vi text not null,
  example_en text,
  example_vi text,
  position smallint not null default 0
);

create table public.media_assets (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  kind text not null check (kind in ('audio', 'image', 'video_embed')),
  storage_path text,
  external_url text,
  provider text,
  duration_s integer,
  credit text,
  license_note text,
  check (storage_path is not null or external_url is not null)
);

create table public.passages (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  body jsonb not null, -- [{ id: "p1", text: "…" }] so evidence can point at a paragraph
  word_count integer,
  topic_id uuid references public.topics (id) on delete set null,
  level_id smallint references public.levels (id) on delete set null
);

create table public.listening_scripts (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  section_no smallint check (section_no between 1 and 4),
  speakers jsonb not null default '[]'::jsonb,
  segments jsonb not null default '[]'::jsonb,
  audio_asset_id uuid references public.media_assets (id) on delete set null
);

create table public.prompts (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  skill text not null check (skill in ('writing', 'speaking')),
  task text not null,
  level_id smallint references public.levels (id) on delete set null,
  topic_id uuid references public.topics (id) on delete set null,
  text text not null,
  visual jsonb,
  image_asset_id uuid references public.media_assets (id) on delete set null,
  cue_card jsonb,
  search_doc tsvector generated always as (to_tsvector('simple', public.f_unaccent(text))) stored
);

create table public.sample_answers (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  prompt_id uuid not null references public.prompts (id) on delete cascade,
  band numeric(2, 1),
  text text not null,
  annotations jsonb not null default '[]'::jsonb,
  audio_asset_id uuid references public.media_assets (id) on delete set null
);

/* ---------------------------- Review and sources ---------------------------- */

-- One provenance row per content entity (lesson, lexical_item, question …).
create table public.content_meta (
  entity_type text not null,
  entity_id uuid not null,
  review_status public.review_status not null default 'ai_draft',
  author text not null,
  reviewed_by uuid references auth.users (id) on delete set null,
  reviewed_at timestamptz,
  version integer not null default 1,
  suitable_levels text[] not null default '{}',
  updated_at timestamptz not null default now(),
  primary key (entity_type, entity_id)
);
create trigger content_meta_touch before update on public.content_meta
  for each row execute function public.touch_updated_at();

create table public.sources (
  id uuid primary key default gen_random_uuid(),
  title text not null unique,
  url text,
  publisher text,
  kind text check (kind in ('curriculum', 'textbook', 'dictionary', 'exam_format', 'video', 'other')),
  accessed_at date,
  note text
);

create table public.content_sources (
  entity_type text not null,
  entity_id uuid not null,
  source_id uuid not null references public.sources (id) on delete cascade,
  note text,
  primary key (entity_type, entity_id, source_id)
);

-- Learners report mistakes in content.
create table public.content_reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  entity_type text not null,
  entity_id uuid not null,
  message text not null check (char_length(message) between 3 and 2000),
  status text not null default 'open' check (status in ('open', 'resolved', 'dismissed')),
  created_at timestamptz not null default now()
);

create index lessons_level_idx on public.lessons (level_id, kind, position);
create index lessons_search_idx on public.lessons using gin (search_doc);
create index lexical_items_search_idx on public.lexical_items using gin (search_doc);
create index lexical_items_headword_trgm on public.lexical_items using gin (public.f_unaccent(headword) extensions.gin_trgm_ops);
create index lexical_items_meaning_trgm on public.lexical_items using gin (public.f_unaccent(meaning_vi) extensions.gin_trgm_ops);
create index lessons_title_trgm on public.lessons using gin (public.f_unaccent(title_en || ' ' || title_vi) extensions.gin_trgm_ops);
create index topics_search_idx on public.topics using gin (search_doc);
create index prompts_search_idx on public.prompts using gin (search_doc);
create index lexical_examples_item_idx on public.lexical_examples (item_id, position);
create index topic_items_item_idx on public.topic_items (item_id);
create index content_sources_entity_idx on public.content_sources (entity_type, entity_id);
