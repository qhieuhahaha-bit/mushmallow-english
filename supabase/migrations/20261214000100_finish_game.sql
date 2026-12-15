-- Learning Games: credit XP, level and streak when a game ends.
--
-- The browser plays the round and reports how many answers were right; XP is
-- computed here (never taken from the client), capped per game and per day,
-- and credited to user_stats, which learners cannot write themselves. Guests
-- get the same numbers back with saved = false.

create or replace function public.finish_game(
  p_game text,
  p_source text,
  p_correct integer,
  p_total integer,
  p_duration_s integer default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  c_games constant text[] := array[
    'flashcards', 'word-matching', 'multiple-choice', 'fill-in-the-blanks', 'sentence-building',
    'word-scramble', 'spelling-challenge', 'grammar-challenge', 'listening-quiz', 'vocabulary-race'];
  c_game_cap constant integer := 60;   -- XP one game can give
  c_day_cap constant integer := 400;   -- XP games can give in one day
  c_level_xp constant integer := 100;  -- XP per level
  v_user uuid := (select auth.uid());
  v_correct integer;
  v_total integer;
  v_xp integer;
  v_today_xp integer;
  v_old public.user_stats%rowtype;
  v_streak integer;
  v_xp_total integer;
  v_level integer;
begin
  if p_game <> all (c_games) then
    raise exception 'unknown game' using errcode = 'P0002';
  end if;
  v_total := greatest(0, least(coalesce(p_total, 0), 100));
  v_correct := greatest(0, least(coalesce(p_correct, 0), v_total));

  -- 2 XP per right answer, +5 for a perfect round of at least 5.
  v_xp := least(v_correct * 2 + case when v_total >= 5 and v_correct = v_total then 5 else 0 end, c_game_cap);

  if v_user is null then
    return jsonb_build_object('saved', false, 'xp', v_xp, 'accuracy',
      case when v_total > 0 then round(100.0 * v_correct / v_total, 1) else 0 end);
  end if;

  select coalesce(sum(xp_earned), 0) into v_today_xp
  from public.game_sessions where user_id = v_user and created_at >= date_trunc('day', now());
  v_xp := greatest(0, least(v_xp, c_day_cap - v_today_xp));

  insert into public.game_sessions (user_id, game_type, source, score, accuracy, xp_earned, duration_s)
  values (v_user, p_game, left(p_source, 60), v_correct,
    case when v_total > 0 then round(100.0 * v_correct / v_total, 2) else 0 end,
    v_xp, case when p_duration_s is null then null else greatest(0, least(p_duration_s, 7200)) end);

  insert into public.user_stats (user_id) values (v_user) on conflict do nothing;
  select * into v_old from public.user_stats where user_id = v_user for update;

  v_streak := case
    when v_old.last_active_date = current_date then v_old.streak_current
    when v_old.last_active_date = current_date - 1 then v_old.streak_current + 1
    else 1 end;
  v_xp_total := v_old.xp + v_xp;
  v_level := v_xp_total / c_level_xp + 1;

  update public.user_stats set
    xp = v_xp_total,
    level = v_level,
    streak_current = v_streak,
    streak_best = greatest(streak_best, v_streak),
    last_active_date = current_date,
    total_minutes = total_minutes + case when p_duration_s is null then 0 else least(p_duration_s, 7200) / 60 end
  where user_id = v_user;

  return jsonb_build_object(
    'saved', true, 'xp', v_xp, 'xp_total', v_xp_total, 'level', v_level,
    'leveled_up', v_level > v_old.level, 'streak', v_streak,
    'level_progress', v_xp_total % c_level_xp, 'level_size', c_level_xp,
    'accuracy', case when v_total > 0 then round(100.0 * v_correct / v_total, 1) else 0 end,
    'day_cap_reached', v_today_xp + v_xp >= c_day_cap);
end;
$$;

revoke all on function public.finish_game(text, text, integer, integer, integer) from public;
grant execute on function public.finish_game(text, text, integer, integer, integer) to anon, authenticated, service_role;
