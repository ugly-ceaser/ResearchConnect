-- Participants must still be able to read a study they applied to after it closes.
create or replace function public.has_applied(study uuid)
returns boolean language sql security definer stable set search_path = ''
as $$
  select exists (select 1 from public.applications where study_id = study and participant_id = auth.uid());
$$;

drop policy "studies: read published or own" on public.studies;
create policy "studies: read published, own or applied" on public.studies
  for select to authenticated
  using (status = 'published' or researcher_id = auth.uid() or public.has_applied(id));

-- Helper functions are for row-level security only: keep them off the public API.
revoke execute on function public.is_researcher() from public, anon;
revoke execute on function public.is_participant() from public, anon;
revoke execute on function public.owns_study(uuid) from public, anon;
revoke execute on function public.has_applied(uuid) from public, anon;
grant execute on function public.is_researcher() to authenticated;
grant execute on function public.is_participant() to authenticated;
grant execute on function public.owns_study(uuid) to authenticated;
grant execute on function public.has_applied(uuid) to authenticated;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.touch_updated_at() from public, anon, authenticated;
revoke execute on function public.profiles_lock_role() from public, anon, authenticated;
revoke execute on function public.applications_status_only() from public, anon, authenticated;
