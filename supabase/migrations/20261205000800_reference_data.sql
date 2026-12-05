-- Fixed structure: the two programs and their levels. Content (topics,
-- lessons, vocabulary …) is loaded by `npm run content:seed`.

insert into public.programs (code, title_en, title_vi) values
  ('foundation', 'English Foundation', 'Tiếng Anh nền tảng (lớp 6–12)'),
  ('ielts', 'IELTS Academy', 'Luyện thi IELTS')
on conflict (code) do nothing;

insert into public.levels (program_id, code, title_en, title_vi, band_min, band_max, position)
select p.id, v.code, v.title_en, v.title_vi, v.band_min, v.band_max, v.position
from public.programs p
join (values
  ('foundation', 'g6', 'Grade 6', 'Lớp 6', null::numeric, null::numeric, 6),
  ('foundation', 'g7', 'Grade 7', 'Lớp 7', null, null, 7),
  ('foundation', 'g8', 'Grade 8', 'Lớp 8', null, null, 8),
  ('foundation', 'g9', 'Grade 9', 'Lớp 9', null, null, 9),
  ('foundation', 'g10', 'Grade 10', 'Lớp 10', null, null, 10),
  ('foundation', 'g11', 'Grade 11', 'Lớp 11', null, null, 11),
  ('foundation', 'g12', 'Grade 12', 'Lớp 12', null, null, 12),
  ('ielts', 'beginner', 'Beginner', 'Beginner', 0, 4.5, 1),
  ('ielts', 'intermediate', 'Intermediate', 'Intermediate', 4.5, 6.0, 2),
  ('ielts', 'upper-intermediate', 'Upper-Intermediate', 'Upper-Intermediate', 6.0, 7.5, 3),
  ('ielts', 'advanced', 'Advanced', 'Advanced', 7.5, 9.0, 4)
) as v (program, code, title_en, title_vi, band_min, band_max, position)
  on v.program::public.program_code = p.code
on conflict (code) do nothing;
