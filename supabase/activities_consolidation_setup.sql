-- ============================================================
-- Sairam UiAutomistix Club — Activities Consolidation Migration
-- ============================================================
-- Run this script in the Supabase SQL Editor.
-- Safe & idempotent:
--   1. Adds `registration_url` and `program_status` to `public.activities`.
--   2. Backfills missing `venue` and any `registration_url` from `public.events`.
--   3. Migrates any record present ONLY in `public.events` into `public.activities`
--      without creating duplicates or overwriting existing Storage image carousels.
--   4. Does NOT delete `public.events` or `event-images` Storage objects until
--      you finish verifying everything works cleanly.
-- ============================================================

-- 1. Extend public.activities for unified program & registration management
alter table public.activities
  add column if not exists registration_url text;

alter table public.activities
  add column if not exists program_status text not null default 'auto';

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'activities_program_status_check'
      and conrelid = 'public.activities'::regclass
  ) then
    alter table public.activities
      add constraint activities_program_status_check
      check (program_status in ('auto', 'upcoming', 'completed'));
  end if;
end
$$;

comment on table public.activities is 'Unified UiAutomistix Club programs, workshops, hackathons, achievements, and upcoming events (2021-present).';

-- 2. Safely backfill missing venue & registration_url from matching public.events rows
do $$
begin
  if exists (
    select 1
    from information_schema.tables
    where table_schema = 'public'
      and table_name = 'events'
  ) then
    -- Fill blank venue or blank registration_url on existing activities
    update public.activities a
    set
      venue = coalesce(nullif(trim(a.venue), ''), nullif(trim(e.location), '')),
      registration_url = coalesce(
        nullif(trim(a.registration_url), ''),
        nullif(trim(e.registration_url), '')
      )
    from public.events e
    where (
      lower(trim(a.title)) = lower(trim(e.title))
      or lower(trim(coalesce(a.detail_title, ''))) = lower(trim(e.title))
    );

    -- Insert any event present ONLY in public.events that does not match any activity
    insert into public.activities (
      title,
      detail_title,
      year,
      activity_date,
      date_label,
      venue,
      category,
      icon,
      summary,
      description,
      image_urls,
      registration_url,
      program_status,
      display_order,
      is_published
    )
    select
      e.title,
      e.title,
      coalesce(extract(year from e.event_date)::integer, extract(year from now())::integer),
      e.event_date::date,
      case
        when e.event_date is not null then to_char(e.event_date::date, 'DD/MM/YYYY')
        else null
      end,
      nullif(trim(e.location), ''),
      'Event',
      'rocket',
      left(coalesce(e.description, ''), 180),
      coalesce(e.description, ''),
      case
        when nullif(trim(e.image_url), '') is not null then array[trim(e.image_url)]
        else '{}'::text[]
      end,
      nullif(trim(e.registration_url), ''),
      case
        when e.event_date is not null and e.event_date::date >= current_date then 'upcoming'
        else 'auto'
      end,
      99,
      lower(coalesce(e.status, 'draft')) = 'published'
    from public.events e
    where not exists (
      select 1
      from public.activities a
      where lower(trim(a.title)) = lower(trim(e.title))
         or lower(trim(coalesce(a.detail_title, ''))) = lower(trim(e.title))
    );
  end if;
end
$$;
