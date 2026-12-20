-- ============================================================
-- Sairam UiAutomistix Club — Rename SCOPE Role "Caption" -> "Captain"
-- ============================================================
-- Run this script once in the Supabase SQL Editor.
-- Safe & idempotent:
--   - Updates existing SCOPE team members in `public.team_members`
--     with role 'Caption' (case-insensitive) to 'Captain'.
--   - Updates legacy `public.scope_members` if present.
--   - Does NOT create tables, alter RLS policies, or change other roles.
-- ============================================================

update public.team_members
set role = 'Captain'
where section = 'scope'
  and lower(trim(coalesce(role, ''))) = 'caption';

do $$
begin
  if exists (
    select 1
    from information_schema.tables
    where table_schema = 'public'
      and table_name = 'scope_members'
  ) then
    update public.scope_members
    set role = 'Captain'
    where lower(trim(coalesce(role, ''))) = 'caption';
  end if;
end
$$;
