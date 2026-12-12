-- ============================================================
-- Sairam UiAutomistix Club — Global Recognition & Storage Setup
-- ============================================================
-- Run this script once in the Supabase SQL Editor.
-- Safe & idempotent: does NOT modify `activities`, `events`,
-- `team_members`, `admin_users`, or existing Storage buckets.
-- ============================================================

-- 1. Section Settings Table (single canonical configuration row)
create table if not exists public.global_recognition_settings (
  id            uuid        primary key default gen_random_uuid(),
  singleton_key text        unique not null default 'default' check (singleton_key = 'default'),
  eyebrow       text        not null default 'Global Recognition',
  heading       text        not null,
  description   text        not null default '',
  poster_url    text,
  is_published  boolean     not null default true,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

comment on table public.global_recognition_settings is 'Section heading, subtitle, poster, and publish state for Global Recognition.';

-- 2. Recognition Year Entries Table
create table if not exists public.global_recognition_entries (
  id            uuid        primary key default gen_random_uuid(),
  academic_year text        not null,
  student_name  text        not null,
  display_order integer     not null default 0 check (display_order >= 0),
  is_current    boolean     not null default false,
  is_active     boolean     not null default true,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

comment on table public.global_recognition_entries is 'Chronological Student Developer Champions timeline entries.';

create index if not exists global_recognition_entries_order_idx
  on public.global_recognition_entries (display_order asc, created_at asc);

create index if not exists global_recognition_entries_active_idx
  on public.global_recognition_entries (is_active)
  where is_active = true;

-- Ensure at most one entry is marked as current year at the database level
create unique index if not exists global_recognition_entries_single_current_idx
  on public.global_recognition_entries (is_current)
  where is_current = true;

-- Prevent duplicate (academic_year, student_name) rows during repeated migrations
create unique index if not exists global_recognition_entries_unique_identity_idx
  on public.global_recognition_entries (lower(trim(academic_year)), lower(trim(student_name)));

-- 3. Auto-update updated_at triggers
create or replace function public.set_global_recognition_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_global_recognition_settings_updated_at on public.global_recognition_settings;
create trigger trg_global_recognition_settings_updated_at
  before update on public.global_recognition_settings
  for each row
  execute function public.set_global_recognition_updated_at();

drop trigger if exists trg_global_recognition_entries_updated_at on public.global_recognition_entries;
create trigger trg_global_recognition_entries_updated_at
  before update on public.global_recognition_entries
  for each row
  execute function public.set_global_recognition_updated_at();

-- 4. Grants & Row Level Security
grant usage on schema public to anon, authenticated;

grant select on table public.global_recognition_settings to anon, authenticated;
grant insert, update, delete on table public.global_recognition_settings to authenticated;

grant select on table public.global_recognition_entries to anon, authenticated;
grant insert, update, delete on table public.global_recognition_entries to authenticated;

alter table public.global_recognition_settings enable row level security;
alter table public.global_recognition_entries enable row level security;

-- Public reads ONLY published settings and active entries when published
drop policy if exists "Public can read published recognition settings" on public.global_recognition_settings;
create policy "Public can read published recognition settings"
  on public.global_recognition_settings
  for select
  to public
  using (is_published = true);

drop policy if exists "Admins can read all recognition settings" on public.global_recognition_settings;
create policy "Admins can read all recognition settings"
  on public.global_recognition_settings
  for select
  to authenticated
  using (
    exists (
      select 1 from public.admin_users au
      where au.user_id = auth.uid()
    )
  );

drop policy if exists "Admins can insert recognition settings" on public.global_recognition_settings;
create policy "Admins can insert recognition settings"
  on public.global_recognition_settings
  for insert
  to authenticated
  with check (
    exists (
      select 1 from public.admin_users au
      where au.user_id = auth.uid()
    )
  );

drop policy if exists "Admins can update recognition settings" on public.global_recognition_settings;
create policy "Admins can update recognition settings"
  on public.global_recognition_settings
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

drop policy if exists "Admins can delete recognition settings" on public.global_recognition_settings;
create policy "Admins can delete recognition settings"
  on public.global_recognition_settings
  for delete
  to authenticated
  using (
    exists (
      select 1 from public.admin_users au
      where au.user_id = auth.uid()
    )
  );

drop policy if exists "Public can read active recognition entries" on public.global_recognition_entries;
create policy "Public can read active recognition entries"
  on public.global_recognition_entries
  for select
  to public
  using (
    is_active = true
    and exists (
      select 1 from public.global_recognition_settings s
      where s.is_published = true
    )
  );

drop policy if exists "Admins can read all recognition entries" on public.global_recognition_entries;
create policy "Admins can read all recognition entries"
  on public.global_recognition_entries
  for select
  to authenticated
  using (
    exists (
      select 1 from public.admin_users au
      where au.user_id = auth.uid()
    )
  );

drop policy if exists "Admins can insert recognition entries" on public.global_recognition_entries;
create policy "Admins can insert recognition entries"
  on public.global_recognition_entries
  for insert
  to authenticated
  with check (
    exists (
      select 1 from public.admin_users au
      where au.user_id = auth.uid()
    )
  );

drop policy if exists "Admins can update recognition entries" on public.global_recognition_entries;
create policy "Admins can update recognition entries"
  on public.global_recognition_entries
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

drop policy if exists "Admins can delete recognition entries" on public.global_recognition_entries;
create policy "Admins can delete recognition entries"
  on public.global_recognition_entries
  for delete
  to authenticated
  using (
    exists (
      select 1 from public.admin_users au
      where au.user_id = auth.uid()
    )
  );

-- Lightweight boolean-only status check so public UI can distinguish
-- "not migrated yet" (show safe fallback) from "admin unpublished" (hide section)
-- without exposing any unpublished text or entries.
create or replace function public.get_global_recognition_status()
returns table (
  has_settings boolean,
  is_published boolean
)
language sql
security definer
stable
set search_path = public
as $$
  select
    exists(select 1 from public.global_recognition_settings),
    coalesce((select s.is_published from public.global_recognition_settings s limit 1), false);
$$;

grant execute on function public.get_global_recognition_status() to anon, authenticated;

-- 5. Public Storage Bucket for Recognition Posters ('recognition-images')
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('recognition-images', 'recognition-images', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public = true,
      file_size_limit = 5242880,
      allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp'];

drop policy if exists "Public can view recognition images" on storage.objects;
create policy "Public can view recognition images"
  on storage.objects
  for select
  to public
  using (bucket_id = 'recognition-images');

drop policy if exists "Admins can upload recognition images" on storage.objects;
create policy "Admins can upload recognition images"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'recognition-images'
    and exists (
      select 1 from public.admin_users au
      where au.user_id = auth.uid()
    )
  );

drop policy if exists "Admins can update recognition images" on storage.objects;
create policy "Admins can update recognition images"
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'recognition-images'
    and exists (
      select 1 from public.admin_users au
      where au.user_id = auth.uid()
    )
  )
  with check (
    bucket_id = 'recognition-images'
    and exists (
      select 1 from public.admin_users au
      where au.user_id = auth.uid()
    )
  );

drop policy if exists "Admins can delete recognition images" on storage.objects;
create policy "Admins can delete recognition images"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'recognition-images'
    and exists (
      select 1 from public.admin_users au
      where au.user_id = auth.uid()
    )
  );

-- 6. Idempotent Seed of Existing Global Recognition Content
insert into public.global_recognition_settings (
  singleton_key,
  eyebrow,
  heading,
  description,
  poster_url,
  is_published
)
values (
  'default',
  'Global Recognition',
  '5th Consecutive Year on the Global Stage!',
  'Our Student Developer Champions continue to shine on the global stage through the UiPath Community, showcasing excellence in automation, innovation, and technology for the fifth consecutive year.',
  '/assets/events/global-stage-champions.jpg',
  true
)
on conflict (singleton_key) do nothing;

insert into public.global_recognition_entries (
  academic_year,
  student_name,
  display_order,
  is_current,
  is_active
)
select v.academic_year, v.student_name, v.display_order, v.is_current, v.is_active
from (
  values
    ('2022 – 2023', 'Shanthini .D',   1, false, true),
    ('2023 – 2024', 'Hemanth .M',     2, false, true),
    ('2024 – 2025', 'Aishvarya .R',   3, false, true),
    ('2025 – 2026', 'Balamurugan .S', 4, false, true),
    ('2026 – 2027', 'Prithyanka SJ',  5, true,  true)
) as v(academic_year, student_name, display_order, is_current, is_active)
where not exists (
  select 1
  from public.global_recognition_entries e
  where lower(trim(e.academic_year)) = lower(trim(v.academic_year))
    and lower(trim(e.student_name)) = lower(trim(v.student_name))
);
