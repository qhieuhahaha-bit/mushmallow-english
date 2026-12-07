-- IELTS practice: reading and listening sets are exercises with a passage or a
-- listening script. Grading also returns where each answer is (evidence) and,
-- for those two skills, an estimated band.

alter table public.exercises
  add column passage_id uuid references public.passages (id) on delete set null,
  add column listening_script_id uuid references public.listening_scripts (id) on delete set null;

-- ts-fsrs (the FSRS scheduler used for flashcards) also tracks the learning step.
alter table public.srs_cards add column learning_steps integer not null default 0;

-- Rough band from a practice score: the score is scaled to 40 questions and
-- read off the commonly published IELTS conversion tables (Listening, Academic
-- Reading). Not an official score; short sets make it rougher still.
create or replace function public.f_band_estimate(p_skill text, p_score numeric, p_max numeric)
returns numeric
language sql
immutable
parallel safe
set search_path = ''
as $$
  with s as (select case when p_max > 0 then round(40 * p_score / p_max) else 0 end as raw)
  select case
    when p_skill = 'listening' then case
      when raw >= 39 then 9 when raw >= 37 then 8.5 when raw >= 35 then 8 when raw >= 32 then 7.5
      when raw >= 30 then 7 when raw >= 26 then 6.5 when raw >= 23 then 6 when raw >= 18 then 5.5
      when raw >= 16 then 5 when raw >= 13 then 4.5 when raw >= 10 then 4 when raw >= 8 then 3.5
      when raw >= 6 then 3 when raw >= 4 then 2.5 when raw >= 2 then 2 when raw >= 1 then 1 else 0 end
    when p_skill = 'reading' then case
      when raw >= 39 then 9 when raw >= 37 then 8.5 when raw >= 35 then 8 when raw >= 33 then 7.5
      when raw >= 30 then 7 when raw >= 27 then 6.5 when raw >= 23 then 6 when raw >= 19 then 5.5
      when raw >= 15 then 5 when raw >= 13 then 4.5 when raw >= 10 then 4 when raw >= 8 then 3.5
      when raw >= 6 then 3 when raw >= 4 then 2.5 when raw >= 2 then 2 when raw >= 1 then 1 else 0 end
  end::numeric(2, 1)
  from s
$$;

grant execute on function public.f_band_estimate(text, numeric, numeric) to anon, authenticated, service_role;

create or replace function public.grade_exercise(p_exercise text, p_responses jsonb, p_time_spent_s integer default null)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_exercise public.exercises%rowtype;
  v_attempt uuid;
  v_results jsonb := '[]'::jsonb;
  v_score numeric := 0;
  v_max numeric := 0;
  r record;
  v_given text;
  v_correct boolean;
  v_answer text;
  v_skill text;
  v_band numeric;
begin
  select * into v_exercise from public.exercises where slug = p_exercise;
  if not found then
    raise exception 'exercise not found' using errcode = 'P0002';
  end if;
  if jsonb_typeof(coalesce(p_responses, '{}'::jsonb)) <> 'object' then
    raise exception 'responses must be an object keyed by question key' using errcode = '22023';
  end if;
  v_skill := case when v_exercise.listening_script_id is not null then 'listening'
                  when v_exercise.passage_id is not null then 'reading' end;

  if v_user is not null then
    insert into public.attempts (user_id, exercise_id, mode, submitted_at, time_spent_s)
    values (v_user, v_exercise.id, 'practice', now(), least(greatest(p_time_spent_s, 0), 86400))
    returning id into v_attempt;
  end if;

  for r in
    select q.id, q.key, q.points, q.options, q.skill_tags, k.accepted, k.explanation_vi, k.evidence
    from public.questions q
    join public.answer_keys k on k.question_id = q.id
    where q.exercise_id = v_exercise.id
    order by q.position
  loop
    v_given := left(p_responses ->> r.key, 500);
    if r.accepted ->> 'kind' = 'choice' then
      v_correct := v_given is not null and v_given = r.accepted ->> 'value';
      select o ->> 'text' into v_answer from jsonb_array_elements(r.options) o where o ->> 'id' = r.accepted ->> 'value';
    else
      v_correct := v_given is not null and exists (
        select 1 from jsonb_array_elements_text(r.accepted -> 'values') a
        where public.f_answer_norm(a) = public.f_answer_norm(v_given)
      );
      v_answer := r.accepted -> 'values' ->> 0;
    end if;

    v_max := v_max + r.points;
    if v_correct then v_score := v_score + r.points; end if;

    v_results := v_results || jsonb_build_object(
      'key', r.key,
      'given', v_given,
      'correct', v_correct,
      'answer', v_answer,
      'explanation', r.explanation_vi,
      'evidence', r.evidence
    );

    if v_user is not null then
      insert into public.attempt_answers (attempt_id, question_id, response, is_correct, points)
      values (v_attempt, r.id, to_jsonb(v_given), v_correct, case when v_correct then r.points else 0 end);

      if not v_correct and v_given is not null and v_given <> '' then
        insert into public.mistakes (user_id, question_id, attempt_id, skill_tags, wrong_response, next_review_at)
        values (v_user, r.id, v_attempt, r.skill_tags, to_jsonb(v_given), now() + interval '1 day')
        on conflict (user_id, question_id) do update set
          attempt_id = excluded.attempt_id, wrong_response = excluded.wrong_response,
          times_wrong = public.mistakes.times_wrong + 1, next_review_at = excluded.next_review_at, resolved_at = null;
      elsif v_correct then
        update public.mistakes set resolved_at = now()
        where user_id = v_user and question_id = r.id and resolved_at is null;
      end if;
    end if;
  end loop;

  v_band := case when v_skill is not null then public.f_band_estimate(v_skill, v_score, v_max) end;

  if v_user is not null then
    update public.attempts set raw_score = v_score, max_score = v_max,
      scaled_score = case when v_max > 0 then round(10 * v_score / v_max, 2) end,
      band_estimate = v_band
    where id = v_attempt;

    if v_exercise.lesson_id is not null then
      insert into public.lesson_progress (user_id, lesson_id, status, percent, last_seen_at)
      values (v_user, v_exercise.lesson_id, 'in_progress', 50, now())
      on conflict (user_id, lesson_id) do update set last_seen_at = now(),
        percent = greatest(public.lesson_progress.percent, 50);
    end if;
  end if;

  return jsonb_build_object(
    'exercise', v_exercise.slug,
    'score', v_score,
    'max', v_max,
    'saved', v_user is not null,
    'skill', v_skill,
    'band', v_band,
    'results', v_results
  );
end;
$$;

revoke all on function public.grade_exercise(text, jsonb, integer) from public;
grant execute on function public.grade_exercise(text, jsonb, integer) to anon, authenticated, service_role;
