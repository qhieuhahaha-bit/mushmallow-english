-- AI feedback for Writing and Speaking: daily quota, token accounting, and the
-- saving of submissions together with the AI's marking.
--
-- Learners cannot write feedback themselves (RLS), so these functions run as
-- the table owner, act only on auth.uid(), and are not granted to guests.

-- Takes one request from today's allowance; refuses once `p_limit` is reached.
create or replace function public.use_ai_quota(p_feature text, p_limit integer)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_used integer;
begin
  if v_user is null then
    raise exception 'sign in required' using errcode = '28000';
  end if;
  if p_feature not in ('writing', 'speaking') or p_limit < 1 then
    raise exception 'bad quota request' using errcode = '22023';
  end if;
  insert into public.ai_usage (user_id, date, feature, requests)
  values (v_user, current_date, p_feature, 0)
  on conflict (user_id, date, feature) do nothing;
  -- One statement takes the slot, so two tabs cannot both pass the limit.
  update public.ai_usage set requests = requests + 1
  where user_id = v_user and date = current_date and feature = p_feature and requests < p_limit
  returning requests into v_used;
  if v_used is null then
    select requests into v_used from public.ai_usage where user_id = v_user and date = current_date and feature = p_feature;
    return jsonb_build_object('allowed', false, 'used', v_used, 'limit', p_limit);
  end if;
  return jsonb_build_object('allowed', true, 'used', v_used, 'limit', p_limit);
end;
$$;

-- Gives the slot back when the AI call failed, so errors do not eat the allowance.
create or replace function public.refund_ai_quota(p_feature text)
returns void
language sql
security definer
set search_path = ''
as $$
  update public.ai_usage set requests = greatest(requests - 1, 0)
  where user_id = (select auth.uid()) and date = current_date and feature = p_feature;
$$;

create or replace function public.add_ai_tokens(p_feature text, p_input bigint, p_output bigint)
returns void
language sql
security definer
set search_path = ''
as $$
  update public.ai_usage
  set input_tokens = input_tokens + greatest(coalesce(p_input, 0), 0), output_tokens = output_tokens + greatest(coalesce(p_output, 0), 0)
  where user_id = (select auth.uid()) and date = current_date and feature = p_feature;
$$;

create or replace function public.save_writing_submission(
  p_prompt text,
  p_text text,
  p_feedback jsonb,
  p_model text,
  p_time_spent_s integer default null,
  p_revision_of uuid default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_id uuid;
begin
  if v_user is null then
    raise exception 'sign in required' using errcode = '28000';
  end if;
  insert into public.writing_submissions (user_id, prompt_id, text, word_count, time_spent_s, feedback, model, revision_of)
  values (
    v_user,
    (select id from public.prompts where slug = p_prompt),
    left(p_text, 20000),
    coalesce(array_length(regexp_split_to_array(btrim(p_text), '\s+'), 1), 0),
    case when p_time_spent_s is null then null else least(greatest(p_time_spent_s, 0), 86400) end,
    p_feedback,
    left(p_model, 80),
    (select id from public.writing_submissions where id = p_revision_of and user_id = v_user))
  returning id into v_id;
  return v_id;
end;
$$;

create or replace function public.save_speaking_submission(
  p_prompt text,
  p_transcript text,
  p_feedback jsonb,
  p_stt_provider text default 'browser'
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_id uuid;
begin
  if v_user is null then
    raise exception 'sign in required' using errcode = '28000';
  end if;
  insert into public.speaking_submissions (user_id, prompt_id, transcript, transcript_edited, stt_provider, feedback)
  values (v_user, (select id from public.prompts where slug = p_prompt), left(p_transcript, 20000), left(p_transcript, 20000),
    left(p_stt_provider, 40), p_feedback)
  returning id into v_id;
  return v_id;
end;
$$;

revoke all on function public.use_ai_quota(text, integer), public.refund_ai_quota(text),
  public.add_ai_tokens(text, bigint, bigint), public.save_writing_submission(text, text, jsonb, text, integer, uuid),
  public.save_speaking_submission(text, text, jsonb, text) from public, anon;
grant execute on function public.use_ai_quota(text, integer), public.refund_ai_quota(text),
  public.add_ai_tokens(text, bigint, bigint), public.save_writing_submission(text, text, jsonb, text, integer, uuid),
  public.save_speaking_submission(text, text, jsonb, text) to authenticated, service_role;
