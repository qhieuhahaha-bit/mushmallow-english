-- Bilingual search across vocabulary, lessons, topics and prompts.
-- Accents and case are ignored on both sides, words match by prefix
-- ("envir" finds "environment"), and a trigram fallback forgives typos
-- in headwords ("enviroment").

create or replace function public.search_query(q text)
returns tsquery
language sql
immutable
set search_path = ''
as $$
  select case when count(*) = 0 then null
    else to_tsquery('simple', string_agg(w || ':*', ' & '))
  end
  from regexp_split_to_table(trim(regexp_replace(public.f_unaccent(coalesce(q, '')), '[^a-z0-9]+', ' ', 'g')), ' ') as w
  where w <> ''
$$;

create or replace function public.search_all(q text, scope text default 'all', max_results integer default 20)
returns table (
  kind text,
  id uuid,
  slug text,
  title text,
  subtitle text,
  level_code text,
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
    select 'lexical_item'::text as kind, li.id, null::text as slug, li.headword as title, li.meaning_vi as subtitle,
           null::text as level_code,
           (ts_rank(li.search_doc, p.tsq) + extensions.similarity(public.f_unaccent(li.headword), p.nq))::real as rank
    from public.lexical_items li, params p
    where scope in ('all', 'vocabulary')
      and p.tsq is not null
      and (li.search_doc @@ p.tsq or extensions.similarity(public.f_unaccent(li.headword), p.nq) > 0.45)
  ),
  lesson as (
    select 'lesson'::text, l.id, l.slug, l.title_en, l.title_vi, lv.code,
           (ts_rank(l.search_doc, p.tsq) + extensions.similarity(public.f_unaccent(l.title_en || ' ' || l.title_vi), p.nq))::real
    from public.lessons l
    join public.levels lv on lv.id = l.level_id, params p
    where scope in ('all', 'lessons') and p.tsq is not null and l.search_doc @@ p.tsq
  ),
  topic as (
    select 'topic'::text, t.id, t.slug, t.title_en, t.title_vi, null::text, ts_rank(t.search_doc, p.tsq)::real
    from public.topics t, params p
    where scope in ('all', 'topics') and p.tsq is not null and t.search_doc @@ p.tsq
  ),
  prompt as (
    select 'prompt'::text, pr.id, pr.slug, left(pr.text, 120), pr.skill, null::text, ts_rank(pr.search_doc, p.tsq)::real
    from public.prompts pr, params p
    where scope in ('all', 'prompts') and p.tsq is not null and pr.search_doc @@ p.tsq
  )
  select * from (
    select * from vocab union all select * from lesson union all select * from topic union all select * from prompt
  ) r
  order by r.rank desc, r.title
  limit (select lim from params)
$$;

grant execute on function public.search_query(text) to anon, authenticated;
grant execute on function public.search_all(text, text, integer) to anon, authenticated;
