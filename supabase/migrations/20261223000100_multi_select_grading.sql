-- "Choose TWO letters" questions (multi_select). Each number of the set is a
-- question with one mark. Its key is {"kind":"set","values":["b","d"],
-- "before":["key of the earlier number"]}: any correct letter earns the mark,
-- but the same letter cannot earn it twice. Map labelling uses "choice".
--
-- The three graders now share one rule for "is this right?" and one for "what
-- is the answer?"; the rest of each function is unchanged.

create or replace function public.f_answer_correct(p_accepted jsonb, p_given text, p_responses jsonb)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select coalesce(case p_accepted ->> 'kind'
    when 'choice' then p_given = p_accepted ->> 'value'
    when 'set' then (p_accepted -> 'values') ? p_given and not exists (
      select 1 from jsonb_array_elements_text(coalesce(p_accepted -> 'before', '[]'::jsonb)) b
      where p_responses ->> b = p_given
    )
    else p_given is not null and exists (
      select 1 from jsonb_array_elements_text(p_accepted -> 'values') a
      where public.f_answer_norm(a) = public.f_answer_norm(p_given)
    )
  end, false)
$$;

create or replace function public.f_answer_text(p_accepted jsonb, p_options jsonb)
returns text
language sql
immutable
set search_path = ''
as $$
  select case p_accepted ->> 'kind'
    when 'choice' then (select o ->> 'text' from jsonb_array_elements(p_options) o where o ->> 'id' = p_accepted ->> 'value')
    when 'set' then (
      select string_agg(o ->> 'text', ' / ' order by o ->> 'id')
      from jsonb_array_elements(p_options) o where (p_accepted -> 'values') ? (o ->> 'id')
    )
    else p_accepted -> 'values' ->> 0
  end
$$;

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

create or replace function public.grade_test(
  p_test text,
  p_responses jsonb,
  p_time_spent_s integer default null,
  p_flags text[] default '{}'
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_test public.tests%rowtype;
  v_attempt uuid;
  v_results jsonb := '[]'::jsonb;
  v_score numeric := 0;
  v_max numeric := 0;
  v_tags jsonb := '{}'::jsonb;
  v_skills jsonb := '{}'::jsonb;
  v_bands jsonb := '{}'::jsonb;
  v_band numeric;
  r record;
  v_given text;
  v_correct boolean;
  v_answer text;
  v_tag text;
  v_skill text;
begin
  select * into v_test from public.tests where slug = p_test;
  if not found then
    raise exception 'test not found' using errcode = 'P0002';
  end if;
  if jsonb_typeof(coalesce(p_responses, '{}'::jsonb)) <> 'object' then
    raise exception 'responses must be an object keyed by question key' using errcode = '22023';
  end if;

  if v_user is not null then
    insert into public.attempts (user_id, test_id, mode, submitted_at, time_spent_s)
    values (v_user, v_test.id, 'exam', now(), least(greatest(p_time_spent_s, 0), 86400))
    returning id into v_attempt;
  end if;

  for r in
    select q.id, q.key, q.points, q.options, q.skill_tags, k.accepted, k.explanation_vi, k.evidence,
      case when e.listening_script_id is not null then 'listening'
           when e.passage_id is not null and v_test.scoring = 'band' then 'reading' end as skill
    from jsonb_array_elements_text(coalesce(v_test.blueprint -> 'parts', '[]'::jsonb)) with ordinality as p(slug, n)
    join public.exercises e on e.slug = p.slug
    join public.questions q on q.exercise_id = e.id
    join public.answer_keys k on k.question_id = q.id
    order by p.n, q.position
  loop
    v_given := left(p_responses ->> r.key, 500);
    v_correct := public.f_answer_correct(r.accepted, v_given, p_responses);
    v_answer := public.f_answer_text(r.accepted, r.options);

    v_max := v_max + r.points;
    if v_correct then v_score := v_score + r.points; end if;

    foreach v_tag in array coalesce(r.skill_tags, '{}'::text[]) loop
      v_tags := v_tags || jsonb_build_object(v_tag, jsonb_build_object(
        'total', coalesce((v_tags -> v_tag ->> 'total')::int, 0) + 1,
        'correct', coalesce((v_tags -> v_tag ->> 'correct')::int, 0) + case when v_correct then 1 else 0 end));
    end loop;
    if r.skill is not null then
      v_skills := v_skills || jsonb_build_object(r.skill, jsonb_build_object(
        'score', coalesce((v_skills -> r.skill ->> 'score')::numeric, 0) + case when v_correct then r.points else 0 end,
        'max', coalesce((v_skills -> r.skill ->> 'max')::numeric, 0) + r.points));
    end if;

    v_results := v_results || jsonb_build_object(
      'key', r.key, 'given', v_given, 'correct', v_correct, 'answer', v_answer,
      'explanation', r.explanation_vi, 'evidence', r.evidence);

    if v_user is not null then
      insert into public.attempt_answers (attempt_id, question_id, response, is_correct, points, flagged)
      values (v_attempt, r.id, to_jsonb(v_given), v_correct, case when v_correct then r.points else 0 end,
        r.key = any(coalesce(p_flags, '{}'::text[])));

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

  if v_max = 0 then
    raise exception 'test has no questions' using errcode = 'P0002';
  end if;

  if v_test.scoring = 'band' then
    for v_skill in select jsonb_object_keys(v_skills) loop
      v_bands := v_bands || jsonb_build_object(v_skill, public.f_band_estimate(v_skill,
        (v_skills -> v_skill ->> 'score')::numeric, (v_skills -> v_skill ->> 'max')::numeric));
    end loop;
    select round(2 * avg(value::numeric)) / 2 into v_band from jsonb_each_text(v_bands);
  end if;

  if v_user is not null then
    update public.attempts set raw_score = v_score, max_score = v_max,
      scaled_score = round(10 * v_score / v_max, 2), band_estimate = v_band, tag_breakdown = v_tags
    where id = v_attempt;
  end if;

  return jsonb_build_object(
    'test', v_test.slug,
    'attempt', v_attempt,
    'score', v_score,
    'max', v_max,
    'saved', v_user is not null,
    'band', v_band,
    'bands', v_bands,
    'skill', case when (select count(*) from jsonb_object_keys(v_skills)) = 1 then (select k from jsonb_object_keys(v_skills) k) end,
    'tags', v_tags,
    'results', v_results
  );
end;
$$;

create or replace function public.review_mistake(p_question text, p_response text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  q record;
  v_given text := left(p_response, 500);
  v_correct boolean;
  v_answer text;
  v_streak smallint;
  v_resolved boolean := false;
  v_next timestamptz;
begin
  if v_user is null then
    raise exception 'sign in required' using errcode = '28000';
  end if;
  select qs.id, qs.options, k.accepted, k.explanation_vi into q
  from public.questions qs join public.answer_keys k on k.question_id = qs.id
  where qs.key = p_question;
  if not found then
    raise exception 'question not found' using errcode = 'P0002';
  end if;

  v_correct := public.f_answer_correct(q.accepted, v_given, '{}'::jsonb);
  v_answer := public.f_answer_text(q.accepted, q.options);

  if v_correct then
    update public.mistakes set
      streak = streak + 1,
      resolved_at = case when streak + 1 >= 2 then now() else null end,
      next_review_at = case when streak + 1 >= 2 then null else now() + interval '3 days' end
    where user_id = v_user and question_id = q.id
    returning streak, resolved_at is not null, next_review_at into v_streak, v_resolved, v_next;
  elsif v_given is not null and v_given <> '' then
    update public.mistakes set
      times_wrong = times_wrong + 1, wrong_response = to_jsonb(v_given),
      resolved_at = null, next_review_at = now() + interval '1 day'
    where user_id = v_user and question_id = q.id
    returning streak, next_review_at into v_streak, v_next;
  end if;

  return jsonb_build_object(
    'key', p_question, 'given', v_given, 'correct', v_correct, 'answer', v_answer,
    'explanation', q.explanation_vi, 'streak', coalesce(v_streak, 0),
    'resolved', coalesce(v_resolved, false), 'nextReviewAt', v_next
  );
end;
$$;
