-- ============================================================
-- Sairam UiAutomistix Club — Activities Table & Storage Setup
-- ============================================================
-- Run this script once in the Supabase SQL Editor.
-- Safe & idempotent: does NOT touch existing `events` table,
-- `team_members`, `admin_users`, or existing Storage buckets.
-- ============================================================

-- 1. Dedicated public.activities table
create table if not exists public.activities (
  id                   uuid        primary key default gen_random_uuid(),
  title                text        not null,
  detail_title         text,
  year                 integer     not null check (year >= 2000 and year <= 2100),
  activity_date        date,
  date_label           text,
  venue                text,
  category             text,
  icon                 text        not null default 'award'
                                   check (icon in ('award', 'sparkles', 'cpu', 'rocket', 'play')),
  summary              text,
  description          text        not null default '',
  description_segments jsonb,
  image_urls           text[]      not null default '{}',
  external_url         text,
  display_order        integer     not null default 0 check (display_order >= 0),
  is_published         boolean     not null default true,
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now()
);

comment on table public.activities is 'Chronological UiAutomistix Club timeline activities (2021-present), independent of Events.';

create index if not exists activities_year_order_idx
  on public.activities (year asc, display_order asc, activity_date asc nulls last, created_at asc);

create index if not exists activities_published_idx
  on public.activities (is_published)
  where is_published = true;

-- Auto-update updated_at timestamp on edits
create or replace function public.set_activities_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_activities_updated_at on public.activities;
create trigger trg_activities_updated_at
  before update on public.activities
  for each row
  execute function public.set_activities_updated_at();

-- 2. Grants & Row Level Security
grant usage on schema public to anon, authenticated;
grant select on table public.activities to anon, authenticated;
grant insert, update, delete on table public.activities to authenticated;

alter table public.activities enable row level security;

drop policy if exists "Public can read published activities" on public.activities;
create policy "Public can read published activities"
  on public.activities
  for select
  to public
  using (is_published = true);

drop policy if exists "Admins can read all activities" on public.activities;
create policy "Admins can read all activities"
  on public.activities
  for select
  to authenticated
  using (
    exists (
      select 1 from public.admin_users au
      where au.user_id = auth.uid()
    )
  );

drop policy if exists "Admins can insert activities" on public.activities;
create policy "Admins can insert activities"
  on public.activities
  for insert
  to authenticated
  with check (
    exists (
      select 1 from public.admin_users au
      where au.user_id = auth.uid()
    )
  );

drop policy if exists "Admins can update activities" on public.activities;
create policy "Admins can update activities"
  on public.activities
  for update
  to authenticated
  using (
    exists (
      select 1 from public.admin_users au
      where au.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.admin_users au
      where au.user_id = auth.uid()
    )
  );

drop policy if exists "Admins can delete activities" on public.activities;
create policy "Admins can delete activities"
  on public.activities
  for delete
  to authenticated
  using (
    exists (
      select 1 from public.admin_users au
      where au.user_id = auth.uid()
    )
  );

-- 3. Public Storage bucket for uploaded activity images ('activity-images')
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('activity-images', 'activity-images', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public = true,
      file_size_limit = 5242880,
      allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp'];

drop policy if exists "Public can view activity images" on storage.objects;
create policy "Public can view activity images"
  on storage.objects
  for select
  to public
  using (bucket_id = 'activity-images');

drop policy if exists "Admins can upload activity images" on storage.objects;
create policy "Admins can upload activity images"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'activity-images'
    and exists (
      select 1 from public.admin_users au
      where au.user_id = auth.uid()
    )
  );

drop policy if exists "Admins can update activity images" on storage.objects;
create policy "Admins can update activity images"
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'activity-images'
    and exists (
      select 1 from public.admin_users au
      where au.user_id = auth.uid()
    )
  )
  with check (
    bucket_id = 'activity-images'
    and exists (
      select 1 from public.admin_users au
      where au.user_id = auth.uid()
    )
  );

drop policy if exists "Admins can delete activity images" on storage.objects;
create policy "Admins can delete activity images"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'activity-images'
    and exists (
      select 1 from public.admin_users au
      where au.user_id = auth.uid()
    )
  );

-- 4. Idempotent migration of all 11 existing Activities page records
insert into public.activities (
  title,
  detail_title,
  year,
  activity_date,
  date_label,
  venue,
  category,
  icon,
  description,
  description_segments,
  image_urls,
  external_url,
  display_order,
  is_published
)
select
  v.title,
  v.detail_title,
  v.year,
  v.activity_date::date,
  v.date_label,
  v.venue,
  v.category,
  v.icon,
  v.description,
  v.description_segments::jsonb,
  v.image_urls,
  v.external_url,
  v.display_order,
  true
from (
  values
    (
      'RPA SKILL-A-THON 2021',
      'RPA SKILL-A-THON 2021',
      2021,
      '2021-12-21',
      '21/12/2021 to 31/12/2021',
      null,
      'Hackathon & Recognition',
      'award',
      E'The Sairam UiAutomistix Club promoted learning and practical exposure in Robotic Process Automation (RPA), automation, teamwork, and innovation. The club participated in the RPA Skill-A-Thon 2021, conducted in association with UiPath Academic Alliance and hosted by ICT Academy.\n\nIn Round 2, Sri Sairam Engineering College successfully secured Second Place among the Top 3 Institutions. The achievement was officially recognized with a Certificate of Recognition, encouraging students to develop technical knowledge, problem-solving skills, teamwork, and interest in emerging automation technologies.',
      '[{"text":"The "},{"text":"Sairam UiAutomistix Club","bold":true},{"text":" promoted learning and practical exposure in "},{"text":"Robotic Process Automation (RPA), automation, teamwork, and innovation","bold":true},{"text":". The club participated in the "},{"text":"RPA Skill-A-Thon 2021","bold":true},{"text":", conducted in association with "},{"text":"UiPath Academic Alliance","bold":true},{"text":" and hosted by "},{"text":"ICT Academy","bold":true},{"text":"."},{"text":"\n\n"},{"text":"In "},{"text":"Round 2","bold":true},{"text":", "},{"text":"Sri Sairam Engineering College","bold":true},{"text":" successfully secured "},{"text":"Second Place among the Top 3 Institutions","bold":true},{"text":". The achievement was officially recognized with a "},{"text":"Certificate of Recognition","bold":true},{"text":", encouraging students to develop technical knowledge, problem-solving skills, teamwork, and interest in emerging automation technologies."}]',
      array['/assets/events/rpa-skill-a-thon-2021-1.png','/assets/events/rpa-skill-a-thon-2021-2.png','/assets/events/rpa-skill-a-thon-2021-3.png','/assets/events/rpa-skill-a-thon-2021-4.png'],
      null,
      1
    ),
    (
      'LETTER OF RECOMMENDATION – UIPATH STUDENT CHAMPION',
      'LETTER OF RECOMMENDATION – UIPATH STUDENT CHAMPION',
      2022,
      '2022-06-13',
      '13/06/2022',
      null,
      'Recognition',
      'award',
      E'Received a Letter of Recommendation for the UiPath Student Champion Program — recognized by Dr. Swagata Sarkar, Professor & HOD, Department of Artificial Intelligence & Data Science, Sri Sairam Engineering College, for academic excellence, technical involvement, leadership, and positive contributions.\n\nThe letter enthusiastically recommends Mr. Hemanth M. for his superior academic performance, active participation in technical events, and selection for the prestigious Innovations for Defence Excellence (iDEX) Innovate 4 Defence Internship.',
      '[{"text":"Received a "},{"text":"Letter of Recommendation for the UiPath Student Champion Program","bold":true},{"text":" — recognized by "},{"text":"Dr. Swagata Sarkar, Professor & HOD, Department of Artificial Intelligence & Data Science, Sri Sairam Engineering College","bold":true},{"text":", for "},{"text":"academic excellence, technical involvement, leadership, and positive contributions","bold":true},{"text":"."},{"text":"\n\n"},{"text":"The letter enthusiastically recommends "},{"text":"Mr. Hemanth M.","bold":true},{"text":" for his superior academic performance, active participation in technical events, and selection for the prestigious "},{"text":"Innovations for Defence Excellence (iDEX) Innovate 4 Defence Internship","bold":true},{"text":"."}]',
      array['/assets/events/lor-uipath-student-champion-2022.png'],
      null,
      1
    ),
    (
      'UiVerse',
      'UiVerse – Hands-on Workshop on AI and UiPath Studio',
      2024,
      '2024-09-25',
      '25/09/2024',
      null,
      'Workshop',
      'sparkles',
      E'Organized technical learning activities focused on Artificial Intelligence, Generative AI, automation, and document understanding. A major activity was “UiVerse – Hands-on Workshop on AI, GenAI and Document Understanding.”\n\nThe workshop provided students with practical exposure through demonstrations, hands-on sessions, and interactive discussions. Students actively participated and gained knowledge about emerging AI technologies and their real-world applications. The event encouraged interaction and knowledge sharing among students, faculty members, and resource persons, enhancing students’ technical awareness, practical skills, creativity, and interest in AI and automation.',
      '[{"text":"Organized technical learning activities focused on "},{"text":"Artificial Intelligence, Generative AI, automation, and document understanding","bold":true},{"text":". A major activity was "},{"text":"“UiVerse – Hands-on Workshop on AI, GenAI and Document Understanding.”","bold":true},{"text":"\n\n"},{"text":"The workshop provided students with practical exposure through "},{"text":"demonstrations, hands-on sessions, and interactive discussions","bold":true},{"text":". Students actively participated and gained knowledge about emerging AI technologies and their real-world applications. The event encouraged interaction and knowledge sharing among "},{"text":"students, faculty members, and resource persons","bold":true},{"text":", enhancing students’ technical awareness, practical skills, creativity, and interest in AI and automation."}]',
      array['/assets/events/uiverse-2024-1.png','/assets/events/uiverse-2024-2.png'],
      null,
      1
    ),
    (
      'INTRODUCTION TO UIPATH',
      'INTRODUCTION TO UIPATH',
      2025,
      '2025-05-10',
      '10/05/2025',
      null,
      'Technical Session',
      'play',
      E'Sairam UiAutomistix focused on creating awareness about Robotic Process Automation (RPA) and UiPath technologies among students through learning-oriented sessions introducing automation concepts and opportunities in the RPA domain.\n\nOne of the key activities was an Introduction to UiPath session, hosted by UiAutomistix, Sri Sairam Engineering College, with participation from students and faculty members. The session helped students understand the basics of UiPath, its applications, and the role of automation in real-world processes. Speaker: Balamurugan S – CSE (Batch 2023–2027).',
      '[{"text":"Sairam UiAutomistix","bold":true},{"text":" focused on creating awareness about "},{"text":"Robotic Process Automation (RPA)","bold":true},{"text":" and "},{"text":"UiPath technologies","bold":true},{"text":" among students through learning-oriented sessions introducing automation concepts and opportunities in the RPA domain."},{"text":"\n\n"},{"text":"One of the key activities was an "},{"text":"Introduction to UiPath","bold":true},{"text":" session, hosted by "},{"text":"UiAutomistix, Sri Sairam Engineering College","bold":true},{"text":", with participation from students and faculty members. The session helped students understand the basics of UiPath, its applications, and the role of automation in real-world processes. "},{"text":"Speaker: Balamurugan S – CSE (Batch 2023–2027).","bold":true}]',
      array['/assets/events/introduction-to-uipath-2025.png'],
      null,
      1
    ),
    (
      'AUTOMATION IN ACTION',
      'AUTOMATION IN ACTION',
      2025,
      '2025-08-15',
      '15/08/2025',
      'Online Session',
      'Technical Session',
      'play',
      E'Automation in Action – A UiPath Experience, an online session organized to introduce students to the fundamentals of Automation and Robotic Process Automation (RPA).\n\nThe session provided insights into the real-world applications of automation through engaging discussions and demonstrations, helping participants understand how automation technologies streamline tasks and improve efficiency. To reinforce learning, a quiz competition was conducted at the end of the session to assess participants’ understanding of automation concepts and encourage active engagement.',
      '[{"text":"Automation in Action – A UiPath Experience","bold":true},{"text":", an "},{"text":"online session","bold":true},{"text":" organized to introduce students to the fundamentals of "},{"text":"Automation and Robotic Process Automation (RPA)","bold":true},{"text":"."},{"text":"\n\n"},{"text":"The session provided insights into the "},{"text":"real-world applications of automation","bold":true},{"text":" through engaging discussions and demonstrations, helping participants understand how automation technologies streamline tasks and improve efficiency. To reinforce learning, a "},{"text":"quiz competition","bold":true},{"text":" was conducted at the end of the session to assess participants’ understanding of automation concepts and encourage active engagement."}]',
      array['/assets/events/automation-in-action-2025-1.png','/assets/events/automation-in-action-2025-2.png'],
      null,
      2
    ),
    (
      'AUTOMATION4SDG PITCHFEST',
      'AUTOMATION4SDG PITCHFEST',
      2025,
      '2025-09-15',
      '15/09/2025',
      null,
      'Competition & Pitchfest',
      'cpu',
      E'Organized Automation4SDG Pitch Fest – “Transforming Automation into Sustainable Solutions” in association with the IEEE Education Society Madras Section and SEC IEEE EduSoc SB.\n\nThe event provided students with a platform to present innovative ideas connecting automation with Sustainable Development Goals (SDGs). Students participated in team-based pitching and presented their solutions to a panel, encouraging innovation, problem-solving, communication, teamwork, and sustainable thinking. Participants received certificates in recognition of their performance, promoting the practical application of automation technologies for real-world and sustainability challenges.',
      '[{"text":"Organized "},{"text":"Automation4SDG Pitch Fest – “Transforming Automation into Sustainable Solutions”","bold":true},{"text":" in association with the "},{"text":"IEEE Education Society Madras Section","bold":true},{"text":" and "},{"text":"SEC IEEE EduSoc SB","bold":true},{"text":"."},{"text":"\n\n"},{"text":"The event provided students with a platform to present innovative ideas connecting "},{"text":"automation with Sustainable Development Goals (SDGs)","bold":true},{"text":". Students participated in team-based pitching and presented their solutions to a panel, encouraging "},{"text":"innovation, problem-solving, communication, teamwork, and sustainable thinking","bold":true},{"text":". Participants received certificates in recognition of their performance, promoting the practical application of automation technologies for real-world and sustainability challenges."}]',
      array['/assets/events/automation4sdg-pitchfest-2025-1.png','/assets/events/automation4sdg-pitchfest-2025-2.png','/assets/events/automation4sdg-pitchfest-2025-3.png'],
      null,
      3
    ),
    (
      'AGENT HACK’25',
      'AGENT HACK’25 (BANGALORE)',
      2025,
      '2025-10-16',
      '16/10/2025',
      'Kristu Jayanti University, Bangalore',
      'Hackathon',
      'award',
      E'Agent Hack’25 – Bangalore, an 8-hour National Hackathon on UiPath Agentic AI, was organized on 16th October 2025 by the Department of CSE, Kristu Jayanti University, in collaboration with UiPath.\n\nThe hackathon focused on building intelligent automation solutions using UiPath Agentic AI technologies. A team from UiAutomistix, Sri Sairam Engineering College actively participated, comprising Balamurugan S – III CSE (UiPath Student Developer Champion), Ganesh S – III CSE, and Mohammed Thaha – III CSE, gaining valuable exposure to advanced automation concepts, collaborative problem-solving, and national-level competition experience.',
      '[{"text":"Agent Hack’25 – Bangalore","bold":true},{"text":", an "},{"text":"8-hour National Hackathon on UiPath Agentic AI","bold":true},{"text":", was organized on "},{"text":"16th October 2025","bold":true},{"text":" by the "},{"text":"Department of CSE, Kristu Jayanti University","bold":true},{"text":", in collaboration with "},{"text":"UiPath","bold":true},{"text":"."},{"text":"\n\n"},{"text":"The hackathon focused on building intelligent automation solutions using "},{"text":"UiPath Agentic AI technologies","bold":true},{"text":". A team from "},{"text":"UiAutomistix, Sri Sairam Engineering College","bold":true},{"text":" actively participated, comprising "},{"text":"Balamurugan S – III CSE (UiPath Student Developer Champion), Ganesh S – III CSE, and Mohammed Thaha – III CSE","bold":true},{"text":", gaining valuable exposure to advanced automation concepts, collaborative problem-solving, and national-level competition experience."}]',
      array['/assets/events/agent-hack-2025-1.png','/assets/events/agent-hack-2025-2.png'],
      null,
      4
    ),
    (
      'AUTONOMIX 2026',
      'AUTONOMIX 2026',
      2026,
      '2026-04-17',
      '17/04/2026',
      null,
      'Hands-on Session',
      'cpu',
      E'During the academic year 2026–2027, the Sairam UiAutomistix Club conducted technical learning activities to enhance students’ understanding of Robotic Process Automation (RPA) and UiPath technologies.\n\nThe activity included an interactive technical session with students participating through hands-on laptop-based learning, providing exposure to automation concepts, demonstrations, and practical applications of UiPath. Students actively participated and gained a better understanding of how automation can simplify and improve real-world processes, encouraging technical learning, practical skills, problem-solving, and innovation.',
      '[{"text":"During the academic year "},{"text":"2026–2027","bold":true},{"text":", the "},{"text":"Sairam UiAutomistix Club","bold":true},{"text":" conducted technical learning activities to enhance students’ understanding of "},{"text":"Robotic Process Automation (RPA) and UiPath technologies","bold":true},{"text":"."},{"text":"\n\n"},{"text":"The activity included an "},{"text":"interactive technical session","bold":true},{"text":" with students participating through "},{"text":"hands-on laptop-based learning","bold":true},{"text":", providing exposure to automation concepts, demonstrations, and practical applications of UiPath. Students actively participated and gained a better understanding of how automation can simplify and improve real-world processes, encouraging "},{"text":"technical learning, practical skills, problem-solving, and innovation","bold":true},{"text":"."}]',
      array['/assets/events/autonomix-2026-1.png','/assets/events/autonomix-2026-2.png'],
      null,
      1
    ),
    (
      'SAIRAM AUTOMATA – FUTURE IN AUTOMATION',
      'SAIRAM AUTOMATA – FUTURE IN AUTOMATION',
      2026,
      '2026-08-22',
      '22/08/2026',
      null,
      'Webinar',
      'rocket',
      E'Sairam UiAutomistix Club organized “Sairam AUTOMATA – Future in Automation,” an online technical session held via Google Meet on 22 August 2026.\n\nThe session featured Mr. H. Sallavudeen, Senior RPA Developer at BMW, who shared valuable insights into Robotic Process Automation, industry practices, emerging automation trends, and career opportunities. The interaction gave students direct exposure to industry perspectives and encouraged them to strengthen their technical skills, industry awareness, and interest in automation.',
      '[{"text":"Sairam UiAutomistix Club","bold":true},{"text":" organized "},{"text":"“Sairam AUTOMATA – Future in Automation,”","bold":true},{"text":" an online technical session held via "},{"text":"Google Meet on 22 August 2026","bold":true},{"text":"."},{"text":"\n\n"},{"text":"The session featured "},{"text":"Mr. H. Sallavudeen, Senior RPA Developer at BMW","bold":true},{"text":", who shared valuable insights into "},{"text":"Robotic Process Automation, industry practices, emerging automation trends, and career opportunities","bold":true},{"text":". The interaction gave students direct exposure to industry perspectives and encouraged them to strengthen their "},{"text":"technical skills, industry awareness, and interest in automation","bold":true},{"text":"."}]',
      array['/assets/events/event%202026-1.jpg'],
      null,
      2
    ),
    (
      'CLUB INAUGURATION & LAUNCHPAD',
      'CLUB INAUGURATION & LAUNCHPAD',
      2026,
      '2026-10-07',
      '07/10/2026',
      'SSR Hall, Sri Sairam Engineering College',
      'Inauguration & Workshop',
      'rocket',
      E'The Sairam UiAutomistix Club proudly inaugurated its journey with the Club Inauguration & Launchpad, marking a new chapter in learning, innovation, and automation at Sri Sairam Engineering College.\n\nThe event officially launched the club and introduced students to the exciting world of Artificial Intelligence and Robotic Process Automation. As part of the Launchpad initiative, a hands-on workshop titled “Your First AI Agent” was conducted to introduce students to Agentic AI and demonstrate how intelligent agents can automate tasks and solve real-world problems.\n\nThe initiative encouraged students to explore emerging technologies, develop practical skills, and begin their journey towards building innovative AI-powered solutions.',
      '[{"text":"The "},{"text":"Sairam UiAutomistix Club","bold":true},{"text":" proudly inaugurated its journey with the "},{"text":"Club Inauguration & Launchpad","bold":true},{"text":", marking a new chapter in "},{"text":"learning, innovation, and automation","bold":true},{"text":" at "},{"text":"Sri Sairam Engineering College","bold":true},{"text":"."},{"text":"\n\n"},{"text":"The event officially launched the club and introduced students to the exciting world of "},{"text":"Artificial Intelligence and Robotic Process Automation","bold":true},{"text":". As part of the Launchpad initiative, a hands-on workshop titled "},{"text":"“Your First AI Agent”","bold":true},{"text":" was conducted to introduce students to "},{"text":"Agentic AI","bold":true},{"text":" and demonstrate how intelligent agents can automate tasks and solve real-world problems."},{"text":"\n\n"},{"text":"The initiative encouraged students to "},{"text":"explore emerging technologies, develop practical skills, and begin their journey towards building innovative AI-powered solutions","bold":true},{"text":"."}]',
      array['/assets/events/club-inauguration-launchpad.jpg'],
      null,
      3
    ),
    (
      'CTRL + AI 1.0 — UNLEASH YOUR AGENTS',
      'CTRL + AI 1.0 — UNLEASH YOUR AGENTS',
      2026,
      '2026-10-09',
      '09/10/2026',
      'Alpha Hall, Sri Sairam Engineering College',
      'Challenge & Hackathon',
      'cpu',
      E'The Sairam UiAutomistix Club organized CTRL + AI 1.0 — Unleash Your Agents, an intensive six-hour Agentic AI challenge designed to encourage innovation, creativity, and hands-on learning among students.\n\nHeld on 9 October 2026 at Alpha Hall, Sri Sairam Engineering College, the event provided participants with an opportunity to explore the power of Artificial Intelligence and develop intelligent AI agents through practical challenges.\n\nThe six-hour challenge encouraged students to apply their technical knowledge, experiment with AI-driven solutions, strengthen their problem-solving abilities, and gain practical exposure to the emerging field of Agentic AI.\n\nThe event fostered collaboration, technical exploration, and innovation, inspiring students to move beyond traditional AI applications and discover the potential of autonomous intelligent agents.',
      '[{"text":"The "},{"text":"Sairam UiAutomistix Club","bold":true},{"text":" organized "},{"text":"CTRL + AI 1.0 — Unleash Your Agents","bold":true},{"text":", an intensive "},{"text":"six-hour Agentic AI challenge","bold":true},{"text":" designed to encourage innovation, creativity, and hands-on learning among students."},{"text":"\n\n"},{"text":"Held on "},{"text":"9 October 2026 at Alpha Hall, Sri Sairam Engineering College","bold":true},{"text":", the event provided participants with an opportunity to explore the power of "},{"text":"Artificial Intelligence","bold":true},{"text":" and develop "},{"text":"intelligent AI agents through practical challenges","bold":true},{"text":"."},{"text":"\n\n"},{"text":"The six-hour challenge encouraged students to apply their technical knowledge, experiment with AI-driven solutions, strengthen their problem-solving abilities, and gain practical exposure to the emerging field of "},{"text":"Agentic AI","bold":true},{"text":"."},{"text":"\n\n"},{"text":"The event fostered collaboration, technical exploration, and innovation, inspiring students to move beyond traditional AI applications and discover the potential of "},{"text":"autonomous intelligent agents","bold":true},{"text":"."}]',
      array['/assets/events/ctrl-ai-unleash-your-agents.jpg'],
      null,
      4
    )
) as v(
  title,
  detail_title,
  year,
  activity_date,
  date_label,
  venue,
  category,
  icon,
  description,
  description_segments,
  image_urls,
  external_url,
  display_order
)
where not exists (
  select 1
  from public.activities a
  where a.year = v.year
    and lower(trim(a.title)) = lower(trim(v.title))
);
