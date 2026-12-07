-- ResearchConnect: schema, row-level security and sign-up trigger.
-- Run in the Supabase SQL editor, or with `supabase db push`.

create type public.user_role as enum ('participant', 'researcher');
create type public.study_status as enum ('draft', 'published', 'closed');
create type public.study_format as enum ('in_person', 'online', 'hybrid');
create type public.application_status as enum ('new', 'under_review', 'accepted', 'declined');

-- ---------------------------------------------------------------- profiles
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  role public.user_role not null default 'participant',
  first_name text not null,
  last_name text not null,
  username text not null unique check (username ~ '^[A-Za-z0-9._-]{4,16}$'),
  date_of_birth date,
  level_of_study text,
  field_of_study text,
  privacy_accepted_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

-- ----------------------------------------------------------------- studies
create table public.studies (
  id uuid primary key default gen_random_uuid(),
  researcher_id uuid not null references public.profiles (id) on delete cascade,
  title text not null check (char_length(title) between 3 and 140),
  description text not null,
  department text,
  study_type text,
  format public.study_format not null,
  duration_minutes integer not null check (duration_minutes > 0),
  compensation text,
  intended_audience text,
  eligibility text[] not null default '{}',
  participants_needed integer not null check (participants_needed > 0),
  deadline date,
  status public.study_status not null default 'draft',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- a draft may be incomplete; a published or closed study may not
  constraint studies_complete_when_live check (
    status = 'draft' or (cardinality(eligibility) >= 1 and deadline is not null)
  )
);
create index studies_status_idx on public.studies (status);
create index studies_researcher_idx on public.studies (researcher_id);

-- ------------------------------------------------------------ applications
-- Applicant details are copied at apply time, so researchers never need to
-- read the profiles table. Only what the applicant agreed to share is stored.
create table public.applications (
  id uuid primary key default gen_random_uuid(),
  study_id uuid not null references public.studies (id) on delete cascade,
  participant_id uuid not null references public.profiles (id) on delete cascade,
  status public.application_status not null default 'new',
  applicant_name text not null,
  applicant_email text not null,
  applicant_course text,
  note text,
  eligibility_confirmed boolean not null check (eligibility_confirmed),
  data_sharing_consent boolean not null check (data_sharing_consent),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (study_id, participant_id)
);
create index applications_study_idx on public.applications (study_id);
create index applications_participant_idx on public.applications (participant_id);

-- ----------------------------------------------------------------- helpers
create or replace function public.is_researcher()
returns boolean language sql security definer stable set search_path = ''
as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'researcher');
$$;

create or replace function public.is_participant()
returns boolean language sql security definer stable set search_path = ''
as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'participant');
$$;

create or replace function public.owns_study(study uuid)
returns boolean language sql security definer stable set search_path = ''
as $$
  select exists (select 1 from public.studies where id = study and researcher_id = auth.uid());
$$;

create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end; $$;

create trigger studies_touch before update on public.studies
  for each row execute function public.touch_updated_at();
create trigger applications_touch before update on public.applications
  for each row execute function public.touch_updated_at();

-- Roles can never be changed from the client.
create or replace function public.profiles_lock_role()
returns trigger language plpgsql as $$
begin
  if new.role <> old.role then raise exception 'role cannot be changed'; end if;
  if new.id <> old.id then raise exception 'id cannot be changed'; end if;
  return new;
end; $$;
create trigger profiles_lock_role before update on public.profiles
  for each row execute function public.profiles_lock_role();

-- A researcher may change an application's status and nothing else.
create or replace function public.applications_status_only()
returns trigger language plpgsql as $$
begin
  if (new.study_id, new.participant_id, new.applicant_name, new.applicant_email,
      new.applicant_course, new.note, new.eligibility_confirmed, new.data_sharing_consent)
     is distinct from
     (old.study_id, old.participant_id, old.applicant_name, old.applicant_email,
      old.applicant_course, old.note, old.eligibility_confirmed, old.data_sharing_consent) then
    raise exception 'only the application status can be updated';
  end if;
  return new;
end; $$;
create trigger applications_status_only before update on public.applications
  for each row execute function public.applications_status_only();

-- --------------------------------------------------------- sign-up trigger
-- Creates the profile from the sign-up form. Only 'participant' and
-- 'researcher' can ever be chosen, and privacy consent is required.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
begin
  if coalesce(meta ->> 'privacy_accepted', 'false') <> 'true' then
    raise exception 'privacy information must be accepted';
  end if;
  insert into public.profiles (id, role, first_name, last_name, username,
                               date_of_birth, level_of_study, field_of_study)
  values (
    new.id,
    case when meta ->> 'role' = 'researcher' then 'researcher'::public.user_role
         else 'participant'::public.user_role end,
    meta ->> 'first_name',
    meta ->> 'last_name',
    meta ->> 'username',
    nullif(meta ->> 'date_of_birth', '')::date,
    nullif(meta ->> 'level_of_study', ''),
    nullif(meta ->> 'field_of_study', '')
  );
  return new;
end; $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------- row-level security
alter table public.profiles enable row level security;
alter table public.studies enable row level security;
alter table public.applications enable row level security;

-- profiles: you can only see and edit your own
create policy "profiles: read own" on public.profiles
  for select to authenticated using (id = auth.uid());
create policy "profiles: update own" on public.profiles
  for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

-- studies: everyone signed in sees published studies; owners see all of theirs
create policy "studies: read published or own" on public.studies
  for select to authenticated
  using (status = 'published' or researcher_id = auth.uid());
create policy "studies: researchers create" on public.studies
  for insert to authenticated
  with check (researcher_id = auth.uid() and public.is_researcher());
create policy "studies: owners update" on public.studies
  for update to authenticated
  using (researcher_id = auth.uid()) with check (researcher_id = auth.uid());
create policy "studies: owners delete drafts" on public.studies
  for delete to authenticated
  using (researcher_id = auth.uid() and status = 'draft');

-- applications: participants see their own; researchers see their studies'
create policy "applications: read own or for own studies" on public.applications
  for select to authenticated
  using (participant_id = auth.uid() or public.owns_study(study_id));
create policy "applications: participants apply to open studies" on public.applications
  for insert to authenticated
  with check (
    participant_id = auth.uid()
    and public.is_participant()
    and exists (
      select 1 from public.studies s
      where s.id = study_id and s.status = 'published'
        and (s.deadline is null or s.deadline >= current_date)
    )
  );
create policy "applications: researchers update status" on public.applications
  for update to authenticated
  using (public.owns_study(study_id)) with check (public.owns_study(study_id));
create policy "applications: participants withdraw new ones" on public.applications
  for delete to authenticated
  using (participant_id = auth.uid() and status = 'new');
