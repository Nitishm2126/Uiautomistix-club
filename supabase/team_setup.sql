-- ============================================================
-- Sairam UiAutomistix Club — Team Members & Photo Storage Setup
-- ============================================================
-- Run this script once in the Supabase SQL Editor.
-- Safe & idempotent: uses IF NOT EXISTS, DROP POLICY IF EXISTS,
-- and inserts existing website team members without duplicates.
-- ============================================================

-- 1. Unified team_members table
create table if not exists public.team_members (
  id             uuid        primary key default gen_random_uuid(),
  name           text        not null,
  section        text        not null check (section in ('office_bearers', 'magic', 'scope')),
  role           text,
  category       text        check (category is null or category in ('existing', 'prospective')),
  year           text,
  department     text,
  designation    text,
  image_url      text,
  linkedin_url   text,
  photo_position text,
  display_order  integer     not null default 0 check (display_order >= 0),
  is_active      boolean     not null default true,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  constraint team_members_magic_category_check
    check (section <> 'magic' or category in ('existing', 'prospective'))
);

comment on table public.team_members is 'Unified club team members across Office Bearers, MAGIC, and SCOPE sections.';

create index if not exists team_members_section_order_idx
  on public.team_members (section, category, display_order asc, created_at asc);

create index if not exists team_members_active_idx
  on public.team_members (is_active)
  where is_active = true;

-- Auto-update updated_at timestamp on edits
create or replace function public.set_team_members_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_team_members_updated_at on public.team_members;
create trigger trg_team_members_updated_at
  before update on public.team_members
  for each row
  execute function public.set_team_members_updated_at();

-- 2. Row Level Security & Role Grants
-- Allow authenticated users to read ONLY their own public.admin_users row
-- (required for team_members / storage.objects RLS checks without exposing to anon)
revoke all on table public.admin_users from anon, public;
grant usage on schema public to authenticated;
grant select on table public.admin_users to authenticated;

alter table public.admin_users enable row level security;

drop policy if exists "Admins can read own admin_users record" on public.admin_users;
create policy "Admins can read own admin_users record"
  on public.admin_users
  for select
  to authenticated
  using (auth.uid() = user_id);

-- public reads active team members only; authorized admins manage all
grant usage on schema public to anon, authenticated;
grant select on table public.team_members to anon, authenticated;
grant insert, update, delete on table public.team_members to authenticated;

alter table public.team_members enable row level security;

drop policy if exists "Public can read active team members" on public.team_members;
create policy "Public can read active team members"
  on public.team_members
  for select
  to public
  using (is_active = true);

drop policy if exists "Admins can read all team members" on public.team_members;
create policy "Admins can read all team members"
  on public.team_members
  for select
  to authenticated
  using (
    exists (
      select 1 from public.admin_users au
      where au.user_id = auth.uid()
    )
  );

drop policy if exists "Admins can insert team members" on public.team_members;
create policy "Admins can insert team members"
  on public.team_members
  for insert
  to authenticated
  with check (
    exists (
      select 1 from public.admin_users au
      where au.user_id = auth.uid()
    )
  );

drop policy if exists "Admins can update team members" on public.team_members;
create policy "Admins can update team members"
  on public.team_members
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

drop policy if exists "Admins can delete team members" on public.team_members;
create policy "Admins can delete team members"
  on public.team_members
  for delete
  to authenticated
  using (
    exists (
      select 1 from public.admin_users au
      where au.user_id = auth.uid()
    )
  );

-- 3. Public storage bucket for team profile photos ('team-photos')
insert into storage.buckets (id, name, public)
values ('team-photos', 'team-photos', true)
on conflict (id) do update set public = true;

drop policy if exists "Public can view team photos" on storage.objects;
create policy "Public can view team photos"
  on storage.objects
  for select
  to public
  using (bucket_id = 'team-photos');

drop policy if exists "Admins can upload team photos" on storage.objects;
create policy "Admins can upload team photos"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'team-photos'
    and exists (
      select 1 from public.admin_users au
      where au.user_id = auth.uid()
    )
  );

drop policy if exists "Admins can update team photos" on storage.objects;
create policy "Admins can update team photos"
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'team-photos'
    and exists (
      select 1 from public.admin_users au
      where au.user_id = auth.uid()
    )
  )
  with check (
    bucket_id = 'team-photos'
    and exists (
      select 1 from public.admin_users au
      where au.user_id = auth.uid()
    )
  );

drop policy if exists "Admins can delete team photos" on storage.objects;
create policy "Admins can delete team photos"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'team-photos'
    and exists (
      select 1 from public.admin_users au
      where au.user_id = auth.uid()
    )
  );

-- 4. Idempotent migration of existing hardcoded website team members (20 total)
insert into public.team_members (
  name,
  section,
  role,
  category,
  year,
  department,
  designation,
  image_url,
  linkedin_url,
  photo_position,
  display_order,
  is_active
)
select
  v.name,
  v.section,
  v.role,
  v.category,
  v.year,
  v.department,
  v.designation,
  v.image_url,
  v.linkedin_url,
  v.photo_position,
  v.display_order,
  true
from (
  values
    -- Office Bearers (5)
    ('Bala Murugan', 'office_bearers', null, null, null, null, 'President', '/assets/team/office-bearers/balamurugan.jpg', 'https://linkedin.com/in/balamurugan-s-cse', 'center 20%', 1),
    ('Ramani', 'office_bearers', null, null, null, null, 'Vice President', '/assets/team/office-bearers/ramani.jpg', 'https://www.linkedin.com/in/ramani-s-149579282', 'center 55%', 2),
    ('Prithyanka', 'office_bearers', null, null, null, null, 'Secretary', '/assets/team/office-bearers/roopadharshini.jpg', 'https://www.linkedin.com/in/prithyankasj', 'center 20%', 3),
    ('Roshini', 'office_bearers', null, null, null, null, 'Joint Secretary', '/assets/team/office-bearers/roshni.jpg', 'https://www.linkedin.com/in/roshini-m-372527282', 'center 20%', 4),
    ('Roopadharshini S', 'office_bearers', null, null, null, null, 'Treasurer', '/assets/team/office-bearers/prithyanka.jpg', 'https://www.linkedin.com/in/roopadharshini-sivasankaran-6283bb294', 'center 25%', 5),

    -- MAGIC Existing Members (5)
    ('Divyasree D', 'magic', 'Mastermind', 'existing', 'III Year', 'IT', null, '/assets/team/magic/divyashree.jpg', 'https://www.linkedin.com/in/divyasree-dhanasankar-a72a41329?utm_source=share_via&utm_content=profile&utm_medium=member_android', null, 1),
    ('Rakshana Devi M', 'magic', 'Advocate', 'existing', 'III Year', 'CSE', null, '/assets/team/magic/rakshana%20devi.jpg', 'https://www.linkedin.com/in/rakshanadevi', null, 2),
    ('Ezhil', 'magic', 'Guide', 'existing', '3rd Year', 'ECE', null, '/assets/team/magic/ezhil.jpg', 'https://www.linkedin.com/in/ezhil-m-517abb325/', null, 3),
    ('Prathisha Narayanan', 'magic', 'Influencer', 'existing', '3rd Year', 'IT', null, '/assets/team/magic/prathisha.jpg', 'https://www.linkedin.com/in/prathisha-narayanan-s-788093315', null, 4),
    ('Sharmila', 'magic', 'Communicator', 'existing', '3rd Year', 'AIML', null, '/assets/team/magic/sharmila.jpg', 'https://www.linkedin.com/in/sharmila-m-5662b933/', null, 5),

    -- MAGIC Prospective Members (5)
    ('Thanishka Yogesh', 'magic', 'Mastermind', 'prospective', '2nd Year', 'CSE', null, '/assets/team/magic/thanishka.jpg', 'https://www.linkedin.com/in/thanishka-yogesh', null, 1),
    ('Shanjeev', 'magic', 'Advocate', 'prospective', '2nd Year', 'IoT', null, '/assets/team/magic/shanjeev.jpg', 'https://www.linkedin.com/in/shanjeev-b-5a2bb4376', null, 2),
    ('Jayashree', 'magic', 'Guide', 'prospective', '2nd Year', 'ECE', null, '/assets/team/magic/jayashree.jpg', 'https://www.linkedin.com/in/jayashree-s-a6057337a', null, 3),
    ('Jeevitha', 'magic', 'Influencer', 'prospective', '2nd Year', 'CSE', null, '/assets/team/magic/jeevitha.jpg', 'https://www.linkedin.com/in/jeevi2212vijay', null, 4),
    ('Harini', 'magic', 'Communicator', 'prospective', '2nd Year', 'IT', null, '/assets/team/magic/harini.jpg', 'https://www.linkedin.com/in/harini-sankar', null, 5),

    -- SCOPE Team Members (5)
    ('Dr. S. Bairavel', 'scope', 'Strategist', null, null, 'Professor / IoT', 'Professor / IoT', '/assets/team/scope/bairavel.jpg', null, null, 1),
    ('Dr. S. Sankari', 'scope', 'Caption', null, null, 'Professor / IT', 'Professor / IT', '/assets/team/scope/sankari.jpg', null, null, 2),
    ('Ms. A. Rajalakshmi', 'scope', 'Organiser', null, null, 'Assistant Professor / Cyber', 'Assistant Professor / Cyber', '/assets/team/scope/rajalakshmi.jpg', null, null, 3),
    ('Mr. M. Gnana Prakash', 'scope', 'Propagator', null, null, 'Assistant Professor / IT', 'Assistant Professor / IT', '/assets/team/scope/gnanaprakash.jpg', null, null, 4),
    ('Ms. M. Meenakshi', 'scope', 'Executer', null, null, 'Assistant Professor / CSE', 'Assistant Professor / CSE', '/assets/team/scope/meenakshi.jpg', null, null, 5)
) as v(name, section, role, category, year, department, designation, image_url, linkedin_url, photo_position, display_order)
where not exists (
  select 1
  from public.team_members tm
  where tm.section = v.section
    and lower(trim(tm.name)) = lower(trim(v.name))
    and coalesce(tm.category, '') = coalesce(v.category, '')
);
