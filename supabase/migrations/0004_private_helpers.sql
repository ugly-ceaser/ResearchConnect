-- RLS helper functions live in a schema the API does not expose.
create schema if not exists private;
grant usage on schema private to authenticated;
alter function public.is_researcher() set schema private;
alter function public.is_participant() set schema private;
alter function public.owns_study(uuid) set schema private;
alter function public.has_applied(uuid) set schema private;
