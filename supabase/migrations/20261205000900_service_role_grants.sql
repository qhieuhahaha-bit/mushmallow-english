-- The server (service role) writes scores, XP, AI feedback and seeds
-- content. Newer Supabase projects no longer grant table privileges to API
-- roles by default, so grant them explicitly. service_role bypasses RLS and
-- its key is only ever used on the server.

grant usage on schema public to service_role;
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
grant execute on all functions in schema public to service_role;

alter default privileges in schema public grant all on tables to service_role;
alter default privileges in schema public grant all on sequences to service_role;
alter default privileges in schema public grant execute on functions to service_role;
