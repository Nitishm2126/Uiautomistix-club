      -- ============================================================
      -- Sairam UiAutomistix Club — Achievements Table & Storage Setup
      -- ============================================================
      -- Run this script once in the Supabase SQL Editor.
      -- Safe & idempotent: does NOT modify existing `activities`,
      -- `team_members`, `announcements`, `global_recognition_*`, or
      -- `admin_users` tables or data.
      -- ============================================================

      -- 1. Dedicated public.achievements table
      create table if not exists public.achievements (
        id               uuid        primary key default gen_random_uuid(),
        title            text        not null check (length(trim(title)) > 0),
        description      text        not null check (length(trim(description)) > 0),
        achievement_date date,
        achievement_year integer     check (achievement_year is null or (achievement_year >= 2000 and achievement_year <= 2100)),
        category         text,
        image_urls       jsonb       not null default '[]'::jsonb check (jsonb_typeof(image_urls) = 'array'),
        instagram_url    text        check (instagram_url is null or instagram_url ~* '^https?://'),
        linkedin_url     text        check (linkedin_url is null or linkedin_url ~* '^https?://'),
        display_order    integer     not null default 0 check (display_order >= 0),
        is_published     boolean     not null default false,
        created_at       timestamptz not null default now(),
        updated_at       timestamptz not null default now()
      );

      comment on table public.achievements is 'Published and draft club achievements, competition wins, and milestones displayed at /achievements.';

      -- 2. Performance & Ordering Indexes
      create index if not exists achievements_display_order_idx
        on public.achievements (display_order asc, achievement_date desc nulls last, created_at desc);

      create index if not exists achievements_published_idx
        on public.achievements (is_published)
        where is_published = true;

      create index if not exists achievements_year_idx
        on public.achievements (achievement_year desc nulls last);

      -- 3. Auto-update updated_at trigger
      create or replace function public.set_achievements_updated_at()
      returns trigger
      language plpgsql
      set search_path = public
      as $$
      begin
        new.updated_at = now();
        return new;
      end;
      $$;

      drop trigger if exists trg_achievements_updated_at on public.achievements;
      create trigger trg_achievements_updated_at
        before update on public.achievements
        for each row
        execute function public.set_achievements_updated_at();

      -- 4. Grants & Strict Row Level Security
      grant usage on schema public to anon, authenticated;
      grant select on table public.achievements to anon, authenticated;
      grant insert, update, delete on table public.achievements to authenticated;

      alter table public.achievements enable row level security;

      drop policy if exists "Public can read published achievements" on public.achievements;
      create policy "Public can read published achievements"
        on public.achievements
        for select
        to public
        using (is_published = true);

      drop policy if exists "Admins can read all achievements" on public.achievements;
      create policy "Admins can read all achievements"
        on public.achievements
        for select
        to authenticated
        using (
          exists (
            select 1 from public.admin_users au
            where au.user_id = auth.uid()
          )
        );

      drop policy if exists "Admins can insert achievements" on public.achievements;
      create policy "Admins can insert achievements"
        on public.achievements
        for insert
        to authenticated
        with check (
          exists (
            select 1 from public.admin_users au
            where au.user_id = auth.uid()
          )
        );

      drop policy if exists "Admins can update achievements" on public.achievements;
      create policy "Admins can update achievements"
        on public.achievements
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

      drop policy if exists "Admins can delete achievements" on public.achievements;
      create policy "Admins can delete achievements"
        on public.achievements
        for delete
        to authenticated
        using (
          exists (
            select 1 from public.admin_users au
            where au.user_id = auth.uid()
          )
        );

      -- 5. Public Storage Bucket for Achievement Images ('achievement-images')
      insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
      values ('achievement-images', 'achievement-images', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
      on conflict (id) do update
        set public = true,
            file_size_limit = 5242880,
            allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp'];

      drop policy if exists "Public can view achievement images" on storage.objects;
      create policy "Public can view achievement images"
        on storage.objects
        for select
        to public
        using (bucket_id = 'achievement-images');

      drop policy if exists "Admins can upload achievement images" on storage.objects;
      create policy "Admins can upload achievement images"
        on storage.objects
        for insert
        to authenticated
        with check (
          bucket_id = 'achievement-images'
          and exists (
            select 1 from public.admin_users au
            where au.user_id = auth.uid()
          )
        );

      drop policy if exists "Admins can update achievement images" on storage.objects;
      create policy "Admins can update achievement images"
        on storage.objects
        for update
        to authenticated
        using (
          bucket_id = 'achievement-images'
          and exists (
            select 1 from public.admin_users au
            where au.user_id = auth.uid()
          )
        )
        with check (
          bucket_id = 'achievement-images'
          and exists (
            select 1 from public.admin_users au
            where au.user_id = auth.uid()
          )
        );

      drop policy if exists "Admins can delete achievement images" on storage.objects;
      create policy "Admins can delete achievement images"
        on storage.objects
        for delete
        to authenticated
        using (
          bucket_id = 'achievement-images'
          and exists (
            select 1 from public.admin_users au
            where au.user_id = auth.uid()
          )
        );
