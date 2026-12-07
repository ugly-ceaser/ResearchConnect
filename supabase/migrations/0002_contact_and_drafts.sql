-- 1. Drafts may be incomplete: relax NOT NULL on fields a draft may not have yet.
alter table public.studies alter column description drop not null;
alter table public.studies alter column format drop not null;
alter table public.studies alter column duration_minutes drop not null;
alter table public.studies alter column participants_needed drop not null;

alter table public.studies drop constraint studies_complete_when_live;
alter table public.studies add constraint studies_complete_when_live check (
  status = 'draft' or (
    description is not null and format is not null and duration_minutes is not null
    and participants_needed is not null and cardinality(eligibility) >= 1 and deadline is not null
  )
);

-- 2. Contact Us messages. Signed-in users can send and read only their own.
create table public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  name text not null,
  email text not null,
  topic text not null,
  message text not null check (char_length(message) between 5 and 4000),
  created_at timestamptz not null default now()
);
alter table public.contact_messages enable row level security;
create policy "contact: insert own" on public.contact_messages
  for insert to authenticated with check (user_id = auth.uid());
create policy "contact: read own" on public.contact_messages
  for select to authenticated using (user_id = auth.uid());
