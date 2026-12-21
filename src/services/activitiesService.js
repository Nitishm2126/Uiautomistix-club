import { supabase } from '../lib/supabase'
import { cachedPublicQuery, invalidatePublicCache } from '../lib/queryCache'
import { LEGACY_ACTIVITIES } from '../data/legacyActivitiesMigration'
import {
  ACTIVITY_IMAGES_BUCKET,
  isSupabaseStorageUrl,
  migrateLocalAssetToStorage,
} from './storageService'

function buildActivityKey(item) {
  return `${Number(item.year) || 0}::${(item.title || '').trim().toLowerCase()}`
}

export function isUpcomingActivity(activity) {
  if (!activity) return false
  const explicitStatus = String(activity.program_status || 'auto').toLowerCase()
  if (explicitStatus === 'upcoming') return true
  if (explicitStatus === 'completed') return false
  if (!activity.activity_date) return false
  const parsed = new Date(`${activity.activity_date}T23:59:59`)
  if (Number.isNaN(parsed.getTime())) return false
  return parsed.getTime() >= Date.now()
}

export function hasConsolidationColumns(rows = []) {
  if (!Array.isArray(rows) || rows.length === 0) return true
  const sample = rows[0]
  return 'registration_url' in sample && 'program_status' in sample
}

function isMissingColumnError(err) {
  if (!err) return false
  const code = String(err.code || '')
  const msg = String(err.message || '')
  return (
    code === 'PGRST204' ||
    msg.includes('registration_url') ||
    msg.includes('program_status')
  )
}

function stripOptionalConsolidationFields(payload) {
  const { registration_url: _reg, program_status: _stage, ...rest } = payload
  return rest
}

export async function getAllActivities() {
  const { data, error } = await supabase
    .from('activities')
    .select('*')
    .order('year', { ascending: true })
    .order('display_order', { ascending: true })
    .order('activity_date', { ascending: true, nullsFirst: false })
    .order('created_at', { ascending: true })

  return { data, error }
}

export async function getPublishedActivities() {
  return cachedPublicQuery('public:activities', async () => {
    const { data, error } = await supabase
      .from('activities')
      .select('*')
      .eq('is_published', true)
      .order('year', { ascending: true })
      .order('display_order', { ascending: true })
      .order('activity_date', { ascending: true, nullsFirst: false })
      .order('created_at', { ascending: true })

    return { data, error }
  })
}

export async function createActivity(activity) {
  const res = await supabase
    .from('activities')
    .insert([activity])
    .select()
    .maybeSingle()

  if (res.error && isMissingColumnError(res.error)) {
    const wantsNewFields =
      Boolean(activity.registration_url) ||
      (activity.program_status && activity.program_status !== 'auto')

    if (!wantsNewFields) {
      return supabase
        .from('activities')
        .insert([stripOptionalConsolidationFields(activity)])
        .select()
        .maybeSingle()
    }

    return {
      data: null,
      error: new Error(
        'Please run supabase/activities_consolidation_setup.sql in Supabase SQL Editor to enable Registration URL and Upcoming Status columns.'
      ),
    }
  }

  return res
}

export async function updateActivity(id, updates) {
  const res = await supabase
    .from('activities')
    .update(updates)
    .eq('id', id)
    .select()
    .maybeSingle()

  if (res.error && isMissingColumnError(res.error)) {
    const wantsNewFields =
      Boolean(updates.registration_url) ||
      (updates.program_status && updates.program_status !== 'auto')

    if (!wantsNewFields) {
      return supabase
        .from('activities')
        .update(stripOptionalConsolidationFields(updates))
        .eq('id', id)
        .select()
        .maybeSingle()
    }

    return {
      data: null,
      error: new Error(
        'Please run supabase/activities_consolidation_setup.sql in Supabase SQL Editor to enable Registration URL and Upcoming Status columns.'
      ),
    }
  }

  return res
}

export async function deleteActivity(id) {
  const { error } = await supabase
    .from('activities')
    .delete()
    .eq('id', id)

  if (!error) invalidatePublicCache('public:activities')
  return { error }
}

/**
 * Idempotently imports the 11 existing Activities page records into `public.activities`.
 * Skips any record whose year + title already exists (case-insensitive).
 */
export async function migrateLegacyActivities() {
  const { data: existing, error: fetchError } = await supabase
    .from('activities')
    .select('title, year')

  if (fetchError) {
    return { insertedCount: 0, skippedCount: 0, error: fetchError }
  }

  const existingKeys = new Set((existing || []).map(buildActivityKey))
  const toInsert = LEGACY_ACTIVITIES.filter((item) => !existingKeys.has(buildActivityKey(item)))

  if (toInsert.length === 0) {
    return {
      insertedCount: 0,
      skippedCount: LEGACY_ACTIVITIES.length,
      error: null,
    }
  }

  const { data: inserted, error: insertError } = await supabase
    .from('activities')
    .insert(toInsert)
    .select()

  if (insertError) {
    return { insertedCount: 0, skippedCount: 0, error: insertError }
  }

  return {
    insertedCount: inserted?.length ?? toInsert.length,
    skippedCount: LEGACY_ACTIVITIES.length - toInsert.length,
    error: null,
  }
}

/**
 * Uploads any local `/assets/events/...` images referenced in `public.activities.image_urls`
 * to the dedicated `activity-images` Supabase Storage bucket, preserving filenames and
 * updating `activities.image_urls` without modifying `events` or deleting local backups.
 */
export async function migrateActivityImagesToStorage(onProgress) {
  const { data: rows, error: fetchError } = await getAllActivities()
  if (fetchError) {
    return { total: 0, migrated: 0, skipped: 0, errors: [fetchError.message] }
  }

  const pendingRows = (rows || []).filter((row) =>
    Array.isArray(row.image_urls)
      ? row.image_urls.some((u) => u && !isSupabaseStorageUrl(u, ACTIVITY_IMAGES_BUCKET) && u.startsWith('/assets/'))
      : false
  )

  if (pendingRows.length === 0) {
    return { total: rows?.length || 0, migrated: 0, skipped: rows?.length || 0, errors: [] }
  }

  let migrated = 0
  const errors = []

  for (let i = 0; i < pendingRows.length; i += 1) {
    const row = pendingRows[i]
    onProgress?.({ current: i + 1, total: pendingRows.length, title: row.title })

    const nextUrls = []
    let rowFailed = false

    for (const url of row.image_urls || []) {
      const trimmed = (url || '').trim()
      if (!trimmed) continue
      if (isSupabaseStorageUrl(trimmed, ACTIVITY_IMAGES_BUCKET) || !trimmed.startsWith('/assets/')) {
        nextUrls.push(trimmed)
        continue
      }

      const fileName = decodeURIComponent(trimmed.replace(/^\/assets\/(?:events|activities)\//, ''))
        .replace(/\\/g, '/')
        .replace(/^\/+/, '')

      const { url: publicUrl, error: uploadError } = await migrateLocalAssetToStorage({
        localUrl: trimmed,
        bucket: ACTIVITY_IMAGES_BUCKET,
        objectPath: `activities/${fileName}`,
      })

      if (uploadError) {
        errors.push(`${row.title} (${fileName}): ${uploadError.message}`)
        rowFailed = true
        break
      }

      nextUrls.push(publicUrl)
    }

    if (rowFailed) continue

    const { error: updateError } = await updateActivity(row.id, { image_urls: nextUrls })
    if (updateError) {
      errors.push(`${row.title} (DB update): ${updateError.message}`)
      continue
    }

    migrated += 1
  }

  return {
    total: pendingRows.length,
    migrated,
    skipped: (rows?.length || 0) - pendingRows.length,
    errors,
  }
}

/**
 * Safely inspects `public.events` (if still present) and syncs any missing
 * records, venues, or registration URLs into `public.activities` idempotently.
 * Preserves existing Storage image URLs without creating duplicates.
 */
export async function syncEventsIntoActivities() {
  const [actRes, evRes] = await Promise.all([
    supabase.from('activities').select('*'),
    supabase.from('events').select('*'),
  ])

  if (actRes.error) {
    return { insertedCount: 0, updatedCount: 0, skippedCount: 0, error: actRes.error }
  }

  if (evRes.error) {
    if (evRes.error.code === 'PGRST205') {
      return { insertedCount: 0, updatedCount: 0, skippedCount: 0, error: null }
    }
    return { insertedCount: 0, updatedCount: 0, skippedCount: 0, error: evRes.error }
  }

  const existingActivities = actRes.data || []
  const legacyEvents = evRes.data || []
  const supportsRegColumns = hasConsolidationColumns(existingActivities)

  const byTitle = new Map()
  existingActivities.forEach((act) => {
    if (act.title) byTitle.set(act.title.trim().toLowerCase(), act)
    if (act.detail_title) byTitle.set(act.detail_title.trim().toLowerCase(), act)
  })

  let insertedCount = 0
  let updatedCount = 0
  let skippedCount = 0

  for (const ev of legacyEvents) {
    const key = (ev.title || '').trim().toLowerCase()
    if (!key) continue

    const match = byTitle.get(key)
    const cleanLoc = (ev.location || '').trim() || null
    const cleanReg = (ev.registration_url || '').trim() || null

    if (match) {
      const updates = {}
      if (!match.venue && cleanLoc) updates.venue = cleanLoc
      if (supportsRegColumns && !match.registration_url && cleanReg) {
        updates.registration_url = cleanReg
      }

      if (Object.keys(updates).length > 0) {
        const { error: updErr } = await updateActivity(match.id, updates)
        if (updErr) return { insertedCount, updatedCount, skippedCount, error: updErr }
        updatedCount += 1
      } else {
        skippedCount += 1
      }
      continue
    }

    const rawDate = ev.event_date ? String(ev.event_date).slice(0, 10) : null
    const parsedYear = rawDate ? Number.parseInt(rawDate.slice(0, 4), 10) : new Date().getFullYear()
    const formattedDateLabel = rawDate
      ? new Date(`${rawDate}T00:00:00`).toLocaleDateString('en-GB')
      : null

    const newActivity = {
      title: ev.title.trim(),
      detail_title: ev.title.trim(),
      year: Number.isFinite(parsedYear) ? parsedYear : new Date().getFullYear(),
      activity_date: rawDate || null,
      date_label: formattedDateLabel,
      venue: cleanLoc,
      category: 'Event',
      icon: 'rocket',
      summary: (ev.description || '').slice(0, 180) || null,
      description: ev.description || '',
      image_urls: ev.image_url ? [ev.image_url.trim()] : [],
      registration_url: cleanReg,
      program_status:
        rawDate && new Date(`${rawDate}T23:59:59`).getTime() >= Date.now()
          ? 'upcoming'
          : 'auto',
      display_order: 99,
      is_published: (ev.status || '').toLowerCase() === 'published',
    }

    const { error: insErr } = await createActivity(newActivity)
    if (insErr) return { insertedCount, updatedCount, skippedCount, error: insErr }
    insertedCount += 1
  }

  return { insertedCount, updatedCount, skippedCount, error: null }
}
