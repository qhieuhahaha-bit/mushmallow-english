-- The 90-day IELTS programme: one row per learner per day.
-- Study time goes to study_sessions too, where ended_at - started_at is the
-- active time (paused minutes are not counted).

create table public.roadmap_days (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  program text not null default 'ielts-90',
  day smallint not null check (day between 1 and 90),
  done_steps text[] not null default '{}' check (cardinality(done_steps) <= 20),
  time_spent_s integer not null default 0 check (time_spent_s >= 0),
  started_at timestamptz not null default now(),
  completed_at timestamptz,
  updated_at timestamptz not null default now(),
  primary key (user_id, program, day)
);

alter table public.roadmap_days enable row level security;
grant select, insert, update, delete on public.roadmap_days to authenticated;
grant all on public.roadmap_days to service_role;
create policy roadmap_days_own on public.roadmap_days for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- Adds study time to a day, ticks or unticks one step, and closes the day.
-- Increments happen here so two open tabs cannot overwrite each other.
create or replace function public.log_roadmap_day(
  p_day integer,
  p_seconds integer default 0,
  p_step text default null,
  p_done boolean default true,
  p_complete boolean default false
)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_seconds integer := least(greatest(coalesce(p_seconds, 0), 0), 900);
begin
  if v_user is null then
    raise exception 'sign in required' using errcode = '28000';
  end if;
  if p_step is not null and p_step !~ '^[a-z_]{2,30}$' then
    raise exception 'invalid step' using errcode = '22023';
  end if;

  insert into public.roadmap_days as d (user_id, day, done_steps, time_spent_s, completed_at)
  values (
    v_user, p_day,
    case when p_step is not null and p_done then array[p_step] else '{}' end,
    v_seconds,
    case when p_complete then now() end
  )
  on conflict (user_id, program, day) do update set
    done_steps = case
      when p_step is null then d.done_steps
      when p_done then array_append(array_remove(d.done_steps, p_step), p_step)
      else array_remove(d.done_steps, p_step)
    end,
    time_spent_s = d.time_spent_s + v_seconds,
    completed_at = coalesce(d.completed_at, excluded.completed_at),
    updated_at = now();

  if v_seconds > 0 then
    update public.study_sessions set ended_at = ended_at + make_interval(secs => v_seconds)
    where id = (
      select s.id from public.study_sessions s
      where s.user_id = v_user and s.activity = 'roadmap' and s.ended_at > now() - interval '5 minutes'
      order by s.ended_at desc limit 1
    );
    if not found then
      insert into public.study_sessions (user_id, activity, started_at, ended_at)
      values (v_user, 'roadmap', now() - make_interval(secs => v_seconds), now());
    end if;
  end if;
end;
$$;
revoke all on function public.log_roadmap_day(integer, integer, text, boolean, boolean) from public, anon;
grant execute on function public.log_roadmap_day(integer, integer, text, boolean, boolean) to authenticated;
