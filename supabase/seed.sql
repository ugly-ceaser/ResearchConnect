-- Fictional sample studies for testing. No real personal information.
-- First register a RESEARCHER account in the app, then run this file.
insert into public.studies
  (researcher_id, title, description, department, study_type, format, duration_minutes,
   compensation, eligibility, participants_needed, deadline, status)
select r.id, s.title, s.description, s.department, s.study_type, s.format::public.study_format,
       s.duration_minutes, s.compensation, s.eligibility, s.participants_needed, s.deadline::date, 'published'
from (select id from public.profiles where role = 'researcher' order by created_at limit 1) r,
(values
 ('Social Media Use and Wellbeing in Young Adults',
  'A one-week survey exploring how daily social media habits relate to mood and life satisfaction. Participation is voluntary and all responses are treated confidentially.',
  'Psychology', 'Survey', 'online', 30, null::text,
  array['Aged 18 to 25','Currently studying at a UK university','Use social media at least once a day'], 50, '2027-01-23'),
 ('Older Adults'' Experiences with Health Apps',
  'A relaxed interview study exploring how older adults use health and fitness apps in daily life.',
  'Health', 'Interview', 'hybrid', 60, '£10 voucher',
  array['Aged 65 or over','Has used a health app in the last year'], 30, '2027-01-02'),
 ('Effects of Remote Working on Team Communication',
  'A short online survey on how working remotely affects communication within teams.',
  'Business', 'Survey', 'online', 20, null,
  array['Currently in paid employment','Works remotely at least one day a week'], 60, '2027-01-30'),
 ('Study Techniques and Exam Performance',
  'An in-person study comparing common revision techniques.',
  'Education', 'Experiment', 'in_person', 40, '£15 voucher',
  array['Undergraduate student','Has an exam this term'], 30, '2027-02-10')
) as s(title, description, department, study_type, format, duration_minutes, compensation, eligibility, participants_needed, deadline);
