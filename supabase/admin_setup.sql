-- ============================================================
-- Sairam UiAutomistix Club — Storage & Events Migration Setup
-- ============================================================
-- Safe to run in Supabase SQL Editor. Preserves existing tables & RLS.
-- ============================================================

-- 1. Create public storage bucket for uploaded event images
insert into storage.buckets (id, name, public)
values ('event-images', 'event-images', true)
on conflict (id) do update set public = true;

-- 2. Storage RLS policies (public read; authorized admin_users write)
drop policy if exists "Public can view event images" on storage.objects;
create policy "Public can view event images"
  on storage.objects for select
  to public
  using (bucket_id = 'event-images');

drop policy if exists "Admins can upload event images" on storage.objects;
create policy "Admins can upload event images"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'event-images'
    and exists (
      select 1 from public.admin_users au
      where au.user_id = auth.uid()
    )
  );

drop policy if exists "Admins can update event images" on storage.objects;
create policy "Admins can update event images"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'event-images'
    and exists (
      select 1 from public.admin_users au
      where au.user_id = auth.uid()
    )
  )
  with check (
    bucket_id = 'event-images'
    and exists (
      select 1 from public.admin_users au
      where au.user_id = auth.uid()
    )
  );

drop policy if exists "Admins can delete event images" on storage.objects;
create policy "Admins can delete event images"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'event-images'
    and exists (
      select 1 from public.admin_users au
      where au.user_id = auth.uid()
    )
  );

-- 3. Idempotent migration of confirmed existing website events into public.events
insert into public.events (title, description, event_date, location, image_url, registration_url, status)
select v.title, v.description, v.event_date::date, v.location, v.image_url, v.registration_url, v.status
from (
  values
    (
      'RPA SKILL-A-THON 2021',
      'The Sairam UiAutomistix Club promoted learning and practical exposure in Robotic Process Automation (RPA), automation, teamwork, and innovation. Sri Sairam Engineering College secured Second Place among the Top 3 Institutions in Round 2 of RPA Skill-A-Thon 2021 conducted in association with UiPath Academic Alliance and hosted by ICT Academy.',
      '2021-12-21',
      'Sri Sairam Engineering College',
      '/assets/events/rpa-skill-a-thon-2021-1.png',
      null,
      'published'
    ),
    (
      'LETTER OF RECOMMENDATION – UIPATH STUDENT CHAMPION',
      'Received a Letter of Recommendation for the UiPath Student Champion Program — recognized by Dr. Swagata Sarkar, Professor & HOD, Department of Artificial Intelligence & Data Science, Sri Sairam Engineering College, recommending Mr. Hemanth M. for academic excellence, leadership, and selection for the iDEX Innovate 4 Defence Internship.',
      '2022-06-13',
      'Sri Sairam Engineering College',
      '/assets/events/lor-uipath-student-champion-2022.png',
      null,
      'published'
    ),
    (
      'UiVerse – Hands-on Workshop on AI and UiPath Studio',
      'Hands-on technical workshop focused on Artificial Intelligence, Generative AI, automation, and Document Understanding with practical demonstrations and interactive discussions.',
      '2024-09-25',
      'Sri Sairam Engineering College',
      '/assets/events/uiverse-2024-1.png',
      null,
      'published'
    ),
    (
      'INTRODUCTION TO UIPATH',
      'Introduction to UiPath session hosted by UiAutomistix, Sri Sairam Engineering College, introducing students to Robotic Process Automation (RPA) and UiPath real-world applications. Speaker: Balamurugan S – CSE (Batch 2023–2027).',
      '2025-05-10',
      'Sri Sairam Engineering College',
      '/assets/events/introduction-to-uipath-2025.png',
      null,
      'published'
    ),
    (
      'AUTOMATION IN ACTION',
      'Online session introducing students to fundamentals and real-world applications of Automation and Robotic Process Automation (RPA), followed by an interactive quiz competition.',
      '2025-08-15',
      'Online Session',
      '/assets/events/automation-in-action-2025-1.png',
      null,
      'published'
    ),
    (
      'AUTOMATION4SDG PITCHFEST',
      'Team-based idea pitching event "Transforming Automation into Sustainable Solutions" organized in association with IEEE Education Society Madras Section and SEC IEEE EduSoc SB.',
      '2025-09-15',
      'Sri Sairam Engineering College',
      '/assets/events/automation4sdg-pitchfest-2025-1.png',
      null,
      'published'
    ),
    (
      'AGENT HACK’25',
      '8-hour National Hackathon on UiPath Agentic AI organized by the Department of CSE, Kristu Jayanti University in collaboration with UiPath, with active participation from UiAutomistix, Sri Sairam Engineering College.',
      '2025-10-16',
      'Kristu Jayanti University, Bangalore',
      '/assets/events/agent-hack-2025-1.png',
      null,
      'published'
    ),
    (
      'AUTONOMIX 2026',
      'Interactive hands-on laptop-based technical session exploring Robotic Process Automation (RPA) and UiPath technologies for real-world process automation.',
      '2026-04-17',
      'Sri Sairam Engineering College',
      '/assets/events/autonomix-2026-1.png',
      null,
      'published'
    ),
    (
      'SAIRAM AUTOMATA – FUTURE IN AUTOMATION',
      'Online technical session held via Google Meet featuring Mr. H. Sallavudeen, Senior RPA Developer at BMW, sharing insights into RPA, industry practices, emerging trends, and career opportunities.',
      '2026-08-22',
      'Google Meet (Online)',
      '/assets/events/event%202026-1.jpg',
      null,
      'published'
    ),
    (
      'CLUB INAUGURATION & LAUNCHPAD',
      'Official inauguration of the Sairam UiAutomistix Club alongside the "Your First AI Agent" hands-on Agentic AI Launchpad workshop.',
      '2026-10-07',
      'SSR Hall, Sri Sairam Engineering College',
      '/assets/events/club-inauguration-launchpad.jpg',
      null,
      'published'
    ),
    (
      'CTRL + AI 1.0 — UNLEASH YOUR AGENTS',
      'Intensive six-hour Agentic AI challenge empowering students to build autonomous intelligent AI agents through practical challenges.',
      '2026-10-09',
      'Alpha Hall, Sri Sairam Engineering College',
      '/assets/events/ctrl-ai-unleash-your-agents.jpg',
      null,
      'published'
    )
) as v(title, description, event_date, location, image_url, registration_url, status)
where not exists (
  select 1 from public.events e where lower(e.title) = lower(v.title)
);
