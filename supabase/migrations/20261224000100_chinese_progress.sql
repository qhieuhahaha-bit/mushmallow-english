-- Mushmallow Chinese (mushmallow-chinese/) shares these accounts. Its learner
-- state lives in one private row per account. The app merges states itself;
-- `revision` lets it notice that another device saved in between.

create table public.chinese_progress (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  data jsonb not null check (jsonb_typeof(data) = 'object' and octet_length(data::text) <= 2000000),
  revision integer not null default 1,
  updated_at timestamptz not null default now()
);

create function public.bump_chinese_progress()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.revision := old.revision + 1;
  new.updated_at := now();
  return new;
end;
$$;

revoke all on function public.bump_chinese_progress() from public, anon, authenticated;

create trigger chinese_progress_bump before update on public.chinese_progress
  for each row execute function public.bump_chinese_progress();

alter table public.chinese_progress enable row level security;
revoke all on public.chinese_progress from anon, authenticated;
grant select, insert (user_id, data), update (data) on public.chinese_progress to authenticated;

create policy chinese_progress_own on public.chinese_progress for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
