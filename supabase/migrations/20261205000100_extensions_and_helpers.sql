-- Mushmallow English: extensions and shared helpers.
-- Supabase keeps extensions in the `extensions` schema.

create schema if not exists extensions;
create extension if not exists unaccent with schema extensions;
create extension if not exists pg_trgm with schema extensions;
create extension if not exists pgcrypto with schema extensions;

-- unaccent() is only STABLE, so it cannot be used in generated columns or
-- indexes. This wrapper pins the dictionary, which makes it safe to mark
-- IMMUTABLE. It also lowercases and maps đ/Đ to d, so "moi truong" finds
-- "môi trường" and "duoc" finds "được".
create or replace function public.f_unaccent(input text)
returns text
language sql
immutable
parallel safe
strict
set search_path = ''
as $$
  select lower(extensions.unaccent('extensions.unaccent'::regdictionary, translate(input, 'đĐ', 'dD')))
$$;

-- Keeps updated_at current on every UPDATE.
create or replace function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- Enumerations shared by several tables.
create type public.review_status as enum ('ai_draft', 'in_review', 'approved', 'rejected');
create type public.user_role as enum ('student', 'editor', 'admin');
create type public.program_code as enum ('foundation', 'ielts');

-- array_to_string() is only STABLE; joining text[] with a space is immutable.
create or replace function public.f_join(parts text[])
returns text
language sql
immutable
parallel safe
set search_path = ''
as $$
  select coalesce(array_to_string(parts, ' '), '')
$$;
