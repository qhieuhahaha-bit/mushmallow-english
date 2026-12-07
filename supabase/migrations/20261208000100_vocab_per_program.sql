-- A word may appear in both programs (English Foundation and IELTS Academy)
-- with its own explanation, examples and word family in each. Within one
-- program a word is still unique.

alter table public.lexical_items
  add column program text not null default 'foundation' check (program in ('foundation', 'ielts'));

-- Items so far linked only to IELTS levels belong to IELTS.
update public.lexical_items li set program = 'ielts'
where exists (
    select 1 from public.topic_items ti
    join public.levels l on l.id = ti.level_id
    join public.programs p on p.id = l.program_id
    where ti.item_id = li.id and p.code = 'ielts')
  and not exists (
    select 1 from public.topic_items ti
    join public.levels l on l.id = ti.level_id
    join public.programs p on p.id = l.program_id
    where ti.item_id = li.id and p.code = 'foundation');

alter table public.lexical_items drop constraint lexical_items_type_headword_pos_key;
alter table public.lexical_items add constraint lexical_items_program_type_headword_pos_key
  unique (program, type, headword, pos);

alter table public.word_families
  add column program text not null default 'foundation' check (program in ('foundation', 'ielts'));
update public.word_families wf set program = 'ielts'
from public.levels l join public.programs p on p.id = l.program_id
where wf.level_id = l.id and p.code = 'ielts';
alter table public.word_families drop constraint word_families_root_key;
alter table public.word_families add constraint word_families_program_root_key unique (program, root);
