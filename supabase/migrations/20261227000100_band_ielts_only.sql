-- Foundation units now have reading texts. grade_exercise gave every text an
-- IELTS band; it now does so for IELTS exercises only. The rest is unchanged.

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
  -- School (Foundation) texts are graded like any exercise: a band only means something for IELTS.
  if not exists (
    select 1 from public.levels l join public.programs p on p.id = l.program_id
    where l.id = v_exercise.level_id and p.code = 'foundation'
  ) then
    v_skill := case when v_exercise.listening_script_id is not null then 'listening'
                    when v_exercise.passage_id is not null then 'reading' end;
  end if;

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
    v_correct := public.f_answer_correct(r.accepted, v_given, p_responses);
    v_answer := public.f_answer_text(r.accepted, r.options);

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
