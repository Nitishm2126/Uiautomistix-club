import { supabase } from '../lib/supabase'
import { LEGACY_ACTIVITIES } from '../data/legacyActivitiesMigration'
import {
  ACTIVITY_IMAGES_BUCKET,
  isSupabaseStorageUrl,
  migrateLocalAssetToStorage,
} from './storageService'

function buildActivityKey(item) {
  return `${Number(item.year) || 0}::${(item.title || '').trim().toLowerCase()}`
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
  const { data, error } = await supabase
    .from('activities')
    .select('*')
    .eq('is_published', true)
    .order('year', { ascending: true })
    .order('display_order', { ascending: true })
    .order('activity_date', { ascending: true, nullsFirst: false })
    .order('created_at', { ascending: true })

  return { data, error }
}

export async function createActivity(activity) {
  const { data, error } = await supabase
    .from('activities')
    .insert([activity])
    .select()
    .maybeSingle()

  return { data, error }
}

export async function updateActivity(id, updates) {
  const { data, error } = await supabase
    .from('activities')
    .update(updates)
    .eq('id', id)
    .select()
    .maybeSingle()

  return { data, error }
}

export async function deleteActivity(id) {
  const { error } = await supabase
    .from('activities')
    .delete()
    .eq('id', id)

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
