-- ============================================================
-- Sairam UiAutomistix Club — Supabase Storage & Security Setup
-- ============================================================
-- Safe & idempotent: creates/updates 'team-photos' and 'event-images'
-- buckets (public read, 5 MB limit, JPG/JPEG/PNG/WebP), ensures
-- admin_users self-read RLS, and restricts Storage writes/deletes
-- exclusively to authenticated authorized admins.
-- ============================================================

-- 1. Ensure authenticated admins can verify their own row in public.admin_users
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

-- 2. Create or update Storage buckets
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('team-photos', 'team-photos', true, 5242880, array['image/jpeg', 'image/png', 'image/webp']),
  ('event-images', 'event-images', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public = true,
      file_size_limit = 5242880,
      allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp'];

-- 3. Storage RLS policies — 'team-photos'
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

-- 4. Storage RLS policies — 'event-images'
drop policy if exists "Public can view event images" on storage.objects;
create policy "Public can view event images"
  on storage.objects
  for select
  to public
  using (bucket_id = 'event-images');

drop policy if exists "Admins can upload event images" on storage.objects;
create policy "Admins can upload event images"
  on storage.objects
  for insert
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
  on storage.objects
  for update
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
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'event-images'
    and exists (
      select 1 from public.admin_users au
      where au.user_id = auth.uid()
    )
  );
