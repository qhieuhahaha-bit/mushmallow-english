-- People: profile, stats and AI usage. One row per auth user.

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text check (char_length(display_name) <= 60),
  role public.user_role not null default 'student',
  track public.program_code,
  grade smallint check (grade between 6 and 12),
  target_band numeric(2, 1) check (target_band between 1 and 9 and target_band * 2 = floor(target_band * 2)),
  ielts_level text check (ielts_level in ('beginner', 'intermediate', 'upper-intermediate', 'advanced')),
  daily_goal_minutes smallint not null default 20 check (daily_goal_minutes between 5 and 240),
  ui_prefs jsonb not null default '{}'::jsonb,
  onboarded_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger profiles_touch before update on public.profiles
  for each row execute function public.touch_updated_at();

create table public.user_stats (
  user_id uuid primary key references auth.users (id) on delete cascade,
  xp integer not null default 0 check (xp >= 0),
  level integer not null default 1 check (level >= 1),
  streak_current integer not null default 0 check (streak_current >= 0),
  streak_best integer not null default 0 check (streak_best >= 0),
  last_active_date date,
  total_minutes integer not null default 0 check (total_minutes >= 0),
  updated_at timestamptz not null default now()
);

create trigger user_stats_touch before update on public.user_stats
  for each row execute function public.touch_updated_at();

-- Per-day AI quota and cost tracking (written by the server only).
create table public.ai_usage (
  user_id uuid not null references auth.users (id) on delete cascade,
  date date not null default current_date,
  feature text not null,
  requests integer not null default 0,
  input_tokens bigint not null default 0,
  output_tokens bigint not null default 0,
  primary key (user_id, date, feature)
);

-- Create the profile and stats rows when someone signs up.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    nullif(left(coalesce(new.raw_user_meta_data ->> 'display_name', new.raw_user_meta_data ->> 'full_name', ''), 60), '')
  );
  insert into public.user_stats (user_id) values (new.id);
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Role checks used by RLS policies. SECURITY DEFINER so they can read
-- profiles without recursing into the profiles policies.
create or replace function public.current_role_is(roles public.user_role[])
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles p where p.id = (select auth.uid()) and p.role = any (roles)
  )
$$;

create or replace function public.is_editor()
returns boolean
language sql
stable
set search_path = ''
as $$
  select public.current_role_is(array['editor', 'admin']::public.user_role[])
$$;
