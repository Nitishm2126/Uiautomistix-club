-- ============================================================
-- Sairam UiAutomistix Club — Safe admin_users & team_members RLS Fix
-- ============================================================
-- Run this in the Supabase SQL Editor.
-- Preserves all existing admin_users rows and existing tables/data.
-- ============================================================

-- Optional: Inspect existing schema, grants, and policies first:
-- select column_name, data_type
-- from information_schema.columns
-- where table_schema = 'public' and table_name = 'admin_users'
-- order by ordinal_position;
--
-- select grantee, privilege_type
-- from information_schema.role_table_grants
-- where table_schema = 'public' and table_name in ('admin_users', 'team_members');
--
-- select tablename, policyname, permissive, roles, cmd, qual, with_check
-- from pg_policies
-- where schemaname = 'public' and tablename in ('admin_users', 'team_members');

-- 1. Lock down admin_users from anon/public and allow authenticated users
--    to read ONLY their own record (needed both for verifyAdminUser() and
--    for team_members / storage.objects RLS subqueries).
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

-- 2. Ensure team_members privileges & RLS policies match (non-destructive)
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
