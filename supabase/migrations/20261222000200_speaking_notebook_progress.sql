-- Speaking Studio, richer notebook, and daily learning totals for the progress page.

/* ----------------------------- Speaking Studio ----------------------------- */

-- `transcript` is what speech recognition heard, untouched; `transcript_edited`
-- is what the learner sent after fixing recognition slips; `corrected_transcript`
-- is the AI's correction. The three are never merged.
alter table public.speaking_submissions
  add column mode text not null default 'practice' check (mode in ('practice', 'mock', 'examiner')),
  add column title text check (char_length(title) <= 200),
  add column turns jsonb,                 -- mock and examiner: [{part, question, answer, audio}]
  add column duration_s integer check (duration_s between 0 and 7200),
  add column speech jsonb,                -- measured from the recording: pace and pauses
  add column corrected_transcript text,
  add column model_answers jsonb,
  add column model text;

alter table public.speaking_submissions
  add constraint speaking_size check (
    char_length(coalesce(transcript, '')) <= 20000 and char_length(coalesce(transcript_edited, '')) <= 20000
    and octet_length(coalesce(turns::text, '')) <= 60000 and octet_length(coalesce(speech::text, '')) <= 4000
  ) not valid;

-- A learner stores their own answer; everything the AI or the audio analysis writes goes through the functions below.
drop policy speaking_own_insert on public.speaking_submissions;
create policy speaking_own_insert on public.speaking_submissions for insert to authenticated
  with check (
    user_id = (select auth.uid()) and feedback is null and pronunciation is null
    and corrected_transcript is null and model_answers is null and model is null
    and (audio_path is null or audio_path like (select auth.uid())::text || '/%')
  );

create or replace function public.save_speaking_result(
  p_id uuid,
  p_feedback jsonb default null,
  p_corrected text default null,
  p_model text default null,
  p_model_answers jsonb default null,
  p_pronunciation jsonb default null
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select auth.uid()) is null then
    raise exception 'sign in required' using errcode = '28000';
  end if;
  update public.speaking_submissions set
    feedback = coalesce(p_feedback, feedback),
    corrected_transcript = coalesce(left(p_corrected, 20000), corrected_transcript),
    model = coalesce(left(p_model, 80), model),
    model_answers = coalesce(p_model_answers, model_answers),
    pronunciation = coalesce(p_pronunciation, pronunciation)
  where id = p_id and user_id = (select auth.uid());
  return found;
end;
$$;
revoke all on function public.save_speaking_result(uuid, jsonb, text, text, jsonb, jsonb) from public, anon;
grant execute on function public.save_speaking_result(uuid, jsonb, text, text, jsonb, jsonb) to authenticated, service_role;

-- More AI features share the daily quota table.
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
  if p_feature not in ('writing', 'speaking', 'model_answers', 'examiner', 'speech') or p_limit < 1 then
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

-- Recordings: a private bucket where each learner reaches only their own folder.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('speaking-audio', 'speaking-audio', false, 5242880, array['audio/webm', 'audio/ogg', 'audio/mp4', 'audio/mpeg', 'audio/wav'])
on conflict (id) do nothing;

create policy speaking_audio_read on storage.objects for select to authenticated
  using (bucket_id = 'speaking-audio' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy speaking_audio_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'speaking-audio' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy speaking_audio_delete on storage.objects for delete to authenticated
  using (bucket_id = 'speaking-audio' and (storage.foldername(name))[1] = (select auth.uid())::text);

/* --------------------------------- Notebook --------------------------------- */

alter table public.notebook_entries
  add column category text not null default 'vocabulary' check (category in
    ('vocabulary', 'collocation', 'grammar', 'speaking_correction', 'expression', 'example', 'mistake')),
  add column details jsonb not null default '{}' check (octet_length(details::text) <= 16000),
  add column learned_at timestamptz,
  -- Entries the learner wrote are reviewed too; library words use srs_cards instead.
  add column due timestamptz,
  add column srs jsonb check (octet_length(srs::text) <= 1000);

update public.notebook_entries n set category = 'collocation'
from public.lexical_items i where i.id = n.item_id and i.type = 'collocation';
update public.notebook_entries set due = now() where item_id is null;

create index notebook_due_idx on public.notebook_entries (user_id, due) where due is not null;

/* --------------------------------- Progress --------------------------------- */

-- What the learner did each day (Vietnam time). Runs with the caller's rights, so RLS applies.
create or replace function public.learning_days(p_from date)
returns table (
  day date, seconds bigint, lessons bigint, new_words bigint, new_collocations bigint,
  reviews bigint, recall_total bigint, recall_ok bigint, attempts bigint, score_avg numeric,
  grammar_total bigint, grammar_ok bigint, speaking bigint, speaking_band numeric
)
language sql
stable
security invoker
set search_path = ''
as $$
  with me as (select auth.uid() as id, (p_from::timestamp at time zone 'Asia/Ho_Chi_Minh') as since),
  rows as (
    select (s.ended_at at time zone 'Asia/Ho_Chi_Minh')::date as d, 'time' as k,
      extract(epoch from s.ended_at - s.started_at)::numeric as a, null::numeric as b
    from public.study_sessions s, me where s.user_id = me.id and s.ended_at >= me.since
    union all
    -- Exercise time already inside a timed session is not counted twice (5 minutes' grace, as on the dashboard).
    select (t.submitted_at at time zone 'Asia/Ho_Chi_Minh')::date, 'time', coalesce(t.time_spent_s, 0), null
    from public.attempts t, me where t.user_id = me.id and t.submitted_at >= me.since
      and not exists (select 1 from public.study_sessions s where s.user_id = me.id and s.ended_at is not null
        and t.submitted_at between s.started_at and s.ended_at + interval '5 minutes')
    union all
    select (g.created_at at time zone 'Asia/Ho_Chi_Minh')::date, 'time', coalesce(g.duration_s, 0), null
    from public.game_sessions g, me where g.user_id = me.id and g.created_at >= me.since
    union all
    select (l.last_seen_at at time zone 'Asia/Ho_Chi_Minh')::date, 'lesson', 1, null
    from public.lesson_progress l, me where l.user_id = me.id and l.status = 'completed' and l.last_seen_at >= me.since
    union all
    select (r.reviewed_at at time zone 'Asia/Ho_Chi_Minh')::date,
      case when r.state_before = 0 then case when i.type = 'collocation' then 'new_col' else 'new_word' end
        when r.state_before = 2 then 'recall' else 'review' end,
      1, case when r.rating > 1 then 1 else 0 end
    from public.review_logs r
    join public.srs_cards c on c.id = r.card_id
    join public.lexical_items i on i.id = c.item_id, me
    where r.user_id = me.id and r.reviewed_at >= me.since
    union all
    select (t.submitted_at at time zone 'Asia/Ho_Chi_Minh')::date, 'attempt', 1, t.scaled_score
    from public.attempts t, me where t.user_id = me.id and t.submitted_at >= me.since
    union all
    select (t.submitted_at at time zone 'Asia/Ho_Chi_Minh')::date, 'grammar', 1, case when aa.is_correct then 1 else 0 end
    from public.attempt_answers aa
    join public.attempts t on t.id = aa.attempt_id
    join public.questions q on q.id = aa.question_id, me
    where t.user_id = me.id and t.submitted_at >= me.since and aa.is_correct is not null
      and exists (select 1 from unnest(q.skill_tags) tag where tag like 'grammar.%')
    union all
    select (p.created_at at time zone 'Asia/Ho_Chi_Minh')::date, 'speaking', 1, (p.feedback ->> 'overall')::numeric
    from public.speaking_submissions p, me where p.user_id = me.id and p.created_at >= me.since
  )
  select d,
    coalesce(sum(a) filter (where k = 'time'), 0)::bigint,
    count(*) filter (where k = 'lesson'),
    count(*) filter (where k = 'new_word'),
    count(*) filter (where k = 'new_col'),
    count(*) filter (where k in ('new_word', 'new_col', 'recall', 'review')),
    count(*) filter (where k = 'recall'),
    coalesce(sum(b) filter (where k = 'recall'), 0)::bigint,
    count(*) filter (where k = 'attempt'),
    avg(b) filter (where k = 'attempt'),
    count(*) filter (where k = 'grammar'),
    coalesce(sum(b) filter (where k = 'grammar'), 0)::bigint,
    count(*) filter (where k = 'speaking'),
    avg(b) filter (where k = 'speaking')
  from rows group by d order by d
$$;

-- Accuracy per skill tag inside a window, to compare one month with the one before.
create or replace function public.skill_accuracy(p_from timestamptz, p_to timestamptz)
returns table (skill_tag text, answered bigint, correct bigint)
language sql
stable
security invoker
set search_path = ''
as $$
  select tag, count(*), count(*) filter (where aa.is_correct)
  from public.attempt_answers aa
  join public.attempts t on t.id = aa.attempt_id
  join public.questions q on q.id = aa.question_id
  cross join lateral unnest(q.skill_tags) as tag
  where t.user_id = (select auth.uid()) and t.submitted_at >= p_from and t.submitted_at < p_to and aa.is_correct is not null
  group by tag
$$;

revoke all on function public.learning_days(date), public.skill_accuracy(timestamptz, timestamptz) from public, anon;
grant execute on function public.learning_days(date), public.skill_accuracy(timestamptz, timestamptz) to authenticated;
