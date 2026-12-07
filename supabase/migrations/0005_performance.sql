-- 0005: performance (investigation recommendations R3 and R7).

-- ------------------------------------------------------------------ R7
-- Wrap auth.uid() in a sub-select so Postgres evaluates it once per query
-- instead of once per row (Supabase advisor 0003_auth_rls_initplan). Same
-- rules as before; only how they are evaluated changes.
alter policy "applications: participants apply to open studies" on public.applications
  with check (
    participant_id = (select auth.uid())
    and private.is_participant()
    and exists (
      select 1 from public.studies s
      where s.id = applications.study_id
        and s.status = 'published'
        and (s.deadline is null or s.deadline >= current_date)
    )
  );
alter policy "applications: participants withdraw new ones" on public.applications
  using (participant_id = (select auth.uid()) and status = 'new');
alter policy "applications: read own or for own studies" on public.applications
  using (participant_id = (select auth.uid()) or private.owns_study(study_id));

alter policy "contact: insert own" on public.contact_messages
  with check (user_id = (select auth.uid()));
alter policy "contact: read own" on public.contact_messages
  using (user_id = (select auth.uid()));

alter policy "profiles: read own" on public.profiles
  using (id = (select auth.uid()));
alter policy "profiles: update own" on public.profiles
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

alter policy "studies: owners delete drafts" on public.studies
  using (researcher_id = (select auth.uid()) and status = 'draft');
alter policy "studies: owners update" on public.studies
  using (researcher_id = (select auth.uid())) with check (researcher_id = (select auth.uid()));
alter policy "studies: read published, own or applied" on public.studies
  using (status = 'published' or researcher_id = (select auth.uid()) or private.has_applied(id));
alter policy "studies: researchers create" on public.studies
  with check (researcher_id = (select auth.uid()) and private.is_researcher());

-- ------------------------------------------------------------------ R3
-- Custom Access Token Hook: the auth server calls this whenever it issues a
-- session token and adds the account's role as a `user_role` claim. The
-- middleware and sign-in then read the role from the (signed) token instead
-- of querying profiles on every request. Roles cannot change after sign-up
-- (profiles_lock_role trigger), so the claim cannot go stale.
-- Enable it in the dashboard: Authentication > Hooks > Customize Access Token
-- (JWT) Claims > Postgres > public.custom_access_token_hook.
-- Until it is enabled, the app falls back to reading profiles (no breakage).
create or replace function public.custom_access_token_hook(event jsonb)
returns jsonb
language plpgsql
stable
set search_path = ''
as $$
declare
  claims jsonb := coalesce(event -> 'claims', '{}'::jsonb);
  account_role public.user_role;
begin
  select p.role into account_role from public.profiles p where p.id = (event ->> 'user_id')::uuid;
  if account_role is not null then
    claims := jsonb_set(claims, '{user_role}', to_jsonb(account_role::text));
  end if;
  return jsonb_set(event, '{claims}', claims);
end;
$$;

-- Only the auth server may run it; it is not callable through the API.
grant usage on schema public to supabase_auth_admin;
grant execute on function public.custom_access_token_hook(jsonb) to supabase_auth_admin;
revoke execute on function public.custom_access_token_hook(jsonb) from authenticated, anon, public;

-- The auth server reads roles (only) through RLS like everyone else.
grant select (id, role) on table public.profiles to supabase_auth_admin;
create policy "profiles: auth server reads roles" on public.profiles
  as permissive for select to supabase_auth_admin using (true);
