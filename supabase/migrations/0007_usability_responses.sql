-- Anonymous usability test feedback from the /testing form (Log Task 3,
-- usability testing plan T01-T11). Nothing identifying is stored: no account,
-- name, email or student number. Anyone may add a response; no one can read
-- responses through the public API. The team reads them in the Supabase
-- dashboard or with the service role.
create table public.usability_responses (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  user_group text not null check (user_group in ('Participant', 'Researcher')),
  level_of_study text not null check (level_of_study in ('Undergraduate', 'Postgraduate taught', 'Postgraduate research', 'Staff', 'Prefer not to say')),
  faculty text not null check (faculty in ('Arts, Design and Social Sciences', 'Business and Law', 'Engineering and Environment', 'Health and Life Sciences', 'Prefer not to say')),
  device text not null check (device in ('Phone', 'Laptop or desktop', 'Tablet')),
  session_mode text not null check (session_mode in ('On my own', 'With a team member')),
  consent boolean not null check (consent),
  tasks jsonb not null check (
    jsonb_typeof(tasks) = 'array'
    and jsonb_array_length(tasks) between 1 and 11
    and pg_column_size(tasks) < 20000
  ),
  overall_rating smallint check (overall_rating between 1 and 5),
  went_well text check (char_length(went_well) <= 2000),
  improve text check (char_length(improve) <= 2000)
);

alter table public.usability_responses enable row level security;

-- Insert only, and only with consent. There is deliberately no select,
-- update or delete policy, so responses cannot be read or changed via the API.
create policy "usability: anyone can add a response with consent" on public.usability_responses
  for insert to anon, authenticated with check (consent is true);

revoke all on public.usability_responses from anon, authenticated;
grant insert on public.usability_responses to anon, authenticated;
