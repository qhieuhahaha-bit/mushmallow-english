-- Grading runs inside the database so answer keys never leave it.
-- grade_exercise() can be called by guests (result only) and by learners
-- (result is also saved: attempt, answers, mistakes, lesson progress).

-- Compare free-text answers ignoring case, extra spaces, curly quotes and
-- final punctuation: "  She doesn’t  like it. " = "she doesn't like it".
create or replace function public.f_answer_norm(input text)
returns text
language sql
immutable
parallel safe
set search_path = ''
as $$
  select trim(regexp_replace(
    regexp_replace(
      regexp_replace(lower(translate(coalesce(input, ''), '’‘“”', '''''""')), '\s+', ' ', 'g'),
      '\s+([,.!?;:])', '\1', 'g'),
    '[\s.!?]+$', ''))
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
begin
  select * into v_exercise from public.exercises where slug = p_exercise;
  if not found then
    raise exception 'exercise not found' using errcode = 'P0002';
  end if;
  if jsonb_typeof(coalesce(p_responses, '{}'::jsonb)) <> 'object' then
    raise exception 'responses must be an object keyed by question key' using errcode = '22023';
  end if;

  if v_user is not null then
    insert into public.attempts (user_id, exercise_id, mode, submitted_at, time_spent_s)
    values (v_user, v_exercise.id, 'practice', now(), least(greatest(p_time_spent_s, 0), 86400))
    returning id into v_attempt;
  end if;

  for r in
    select q.id, q.key, q.points, q.options, q.skill_tags, k.accepted, k.explanation_vi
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
      'explanation', r.explanation_vi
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

  if v_user is not null then
    update public.attempts set raw_score = v_score, max_score = v_max,
      scaled_score = case when v_max > 0 then round(10 * v_score / v_max, 2) end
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
    'results', v_results
  );
end;
$$;

revoke all on function public.grade_exercise(text, jsonb, integer) from public;
grant execute on function public.grade_exercise(text, jsonb, integer) to anon, authenticated, service_role;
grant execute on function public.f_answer_norm(text) to anon, authenticated, service_role;

-- Search results now say what kind of thing they are, and where vocabulary is taught.
drop function if exists public.search_all(text, text, integer);
create function public.search_all(q text, scope text default 'all', max_results integer default 20)
returns table (
  kind text,
  category text,
  id uuid,
  slug text,
  title text,
  subtitle text,
  level_code text,
  topic_slug text,
  rank real
)
language sql
stable
set search_path = ''
as $$
  with params as (
    select public.search_query(q) as tsq,
           public.f_unaccent(trim(coalesce(q, ''))) as nq,
           least(greatest(coalesce(max_results, 20), 1), 50) as lim
  ),
  vocab as (
    select 'lexical_item'::text as kind, li.type as category, li.id, null::text as slug, li.headword as title,
           li.meaning_vi as subtitle, place.level_code, place.topic_slug,
           (ts_rank(li.search_doc, p.tsq) + extensions.similarity(public.f_unaccent(li.headword), p.nq))::real as rank
    from public.lexical_items li
    cross join params p
    left join lateral (
      select lv.code as level_code, t.slug as topic_slug
      from public.topic_items ti
      join public.levels lv on lv.id = ti.level_id
      join public.topics t on t.id = ti.topic_id
      where ti.item_id = li.id
      order by lv.position, t.position
      limit 1
    ) place on true
    where scope in ('all', 'vocabulary')
      and p.tsq is not null
      and (li.search_doc @@ p.tsq or extensions.similarity(public.f_unaccent(li.headword), p.nq) > 0.45)
  ),
  lesson as (
    select 'lesson'::text, l.kind, l.id, l.slug, l.title_en, l.title_vi, lv.code, t.slug,
           (ts_rank(l.search_doc, p.tsq) + extensions.similarity(public.f_unaccent(l.title_en || ' ' || l.title_vi), p.nq))::real
    from public.lessons l
    join public.levels lv on lv.id = l.level_id
    left join public.topics t on t.id = l.topic_id
    cross join params p
    where scope in ('all', 'lessons') and p.tsq is not null and l.search_doc @@ p.tsq
  ),
  topic as (
    select 'topic'::text, 'topic'::text, t.id, t.slug, t.title_en, t.title_vi,
           (select lv.code from public.level_topics lt join public.levels lv on lv.id = lt.level_id where lt.topic_id = t.id order by lv.position limit 1),
           t.slug, ts_rank(t.search_doc, p.tsq)::real
    from public.topics t, params p
    where scope in ('all', 'topics') and p.tsq is not null and t.search_doc @@ p.tsq
  ),
  prompt as (
    select 'prompt'::text, pr.task, pr.id, pr.slug, left(pr.text, 120), pr.skill, null::text, null::text, ts_rank(pr.search_doc, p.tsq)::real
    from public.prompts pr, params p
    where scope in ('all', 'prompts') and p.tsq is not null and pr.search_doc @@ p.tsq
  )
  select * from (
    select * from vocab union all select * from lesson union all select * from topic union all select * from prompt
  ) r
  order by r.rank desc, r.title
  limit (select lim from params)
$$;

grant execute on function public.search_all(text, text, integer) to anon, authenticated, service_role;
