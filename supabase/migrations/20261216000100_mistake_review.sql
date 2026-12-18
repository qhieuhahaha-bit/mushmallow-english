-- Mistake notebook: re-answering a wrong question schedules the next review.
-- Two correct reviews in a row (3 days apart) close the mistake; a wrong one
-- starts again from tomorrow.

alter table public.mistakes add column streak smallint not null default 0;

-- A new wrong answer from any grader (exercise, test, review) restarts the streak.
create or replace function public.mistakes_reset_streak()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.times_wrong > old.times_wrong then
    new.streak := 0;
  end if;
  return new;
end;
$$;

create trigger mistakes_reset_streak
before update on public.mistakes
for each row execute function public.mistakes_reset_streak();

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

  if q.accepted ->> 'kind' = 'choice' then
    v_correct := v_given is not null and v_given = q.accepted ->> 'value';
    select o ->> 'text' into v_answer from jsonb_array_elements(q.options) o where o ->> 'id' = q.accepted ->> 'value';
  else
    v_correct := v_given is not null and exists (
      select 1 from jsonb_array_elements_text(q.accepted -> 'values') a
      where public.f_answer_norm(a) = public.f_answer_norm(v_given)
    );
    v_answer := q.accepted -> 'values' ->> 0;
  end if;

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

revoke all on function public.review_mistake(text, text) from public, anon;
grant execute on function public.review_mistake(text, text) to authenticated, service_role;
