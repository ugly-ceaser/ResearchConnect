-- Landing page swipe deck: real open studies for visitors who aren't signed in.
-- The studies table stays closed to anonymous users (RLS is "to authenticated");
-- this function hands out only what a card shows, for published studies that
-- are still open, with at most two criteria and nothing about the researcher.
create or replace function public.landing_studies(max_count integer default 6)
returns table (
  id uuid,
  title text,
  department text,
  study_type text,
  format text,
  duration_minutes integer,
  compensation text,
  eligibility text[],
  deadline date
)
language sql stable security definer set search_path = ''
as $$
  select s.id, s.title, s.department, s.study_type, s.format::text, s.duration_minutes,
         s.compensation, s.eligibility[1:2], s.deadline
  from public.studies s
  where s.status = 'published'
    and (s.deadline is null or s.deadline >= current_date)
  order by s.created_at desc
  limit least(greatest(coalesce(max_count, 6), 1), 12);
$$;

revoke execute on function public.landing_studies(integer) from public;
grant execute on function public.landing_studies(integer) to anon, authenticated;
