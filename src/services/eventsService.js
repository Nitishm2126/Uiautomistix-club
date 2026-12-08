import { supabase } from '../lib/supabase'
import { LEGACY_WEBSITE_EVENTS } from '../data/legacyEventsMigration'
import {
  EVENT_IMAGES_BUCKET,
  isSupabaseStorageUrl,
  migrateLocalAssetToStorage,
} from './storageService'

export async function getAllEvents() {
  const { data, error } = await supabase
    .from('events')
    .select('*')
    .order('event_date', { ascending: false, nullsFirst: false })
    .order('created_at', { ascending: false })

  return { data, error }
}

export async function getPublishedEvents() {
  const { data, error } = await supabase
    .from('events')
    .select('*')
    .eq('status', 'published')
    .order('event_date', { ascending: false, nullsFirst: false })
    .order('created_at', { ascending: false })

  return { data, error }
}

export async function getEventById(id) {
  const { data, error } = await supabase
    .from('events')
    .select('*')
    .eq('id', id)
    .maybeSingle()

  return { data, error }
}

export async function createEvent(event) {
  const { data, error } = await supabase
    .from('events')
    .insert([event])
    .select()
    .maybeSingle()
  return { data, error }
}

export async function updateEvent(id, event) {
  const { data, error } = await supabase
    .from('events')
    .update(event)
    .eq('id', id)
    .select()
    .maybeSingle()
  return { data, error }
}

export async function deleteEvent(id) {
  const { error } = await supabase
    .from('events')
    .delete()
    .eq('id', id)
  return { error }
}

/**
 * Idempotently imports confirmed existing website events into Supabase `events`.
 * Skips any record whose title already exists (case-insensitive).
 */
export async function migrateLegacyEvents() {
  const { data: existing, error: fetchError } = await supabase
    .from('events')
    .select('title')

  if (fetchError) {
    return { insertedCount: 0, skippedCount: 0, error: fetchError }
  }

  const existingTitles = new Set(
    (existing || []).map((row) => (row.title || '').trim().toLowerCase())
  )

  const toInsert = LEGACY_WEBSITE_EVENTS.filter(
    (ev) => !existingTitles.has(ev.title.trim().toLowerCase())
  )

  if (toInsert.length === 0) {
    return {
      insertedCount: 0,
      skippedCount: LEGACY_WEBSITE_EVENTS.length,
      error: null,
    }
  }

  const { data: inserted, error: insertError } = await supabase
    .from('events')
    .insert(toInsert)
    .select()

  if (insertError) {
    return { insertedCount: 0, skippedCount: 0, error: insertError }
  }

  return {
    insertedCount: (inserted || []).length,
    skippedCount: LEGACY_WEBSITE_EVENTS.length - (inserted || []).length,
    error: null,
  }
}

/**
 * Uploads any local `/assets/events/...` posters in `events` to the `event-images`
 * Supabase Storage bucket, verifies public URLs, and updates `events.image_url` in Supabase.
 */
export async function migrateEventImagesToStorage(onProgress) {
  const { data: rows, error: fetchError } = await getAllEvents()
  if (fetchError) {
    return { total: 0, migrated: 0, skipped: 0, errors: [fetchError.message] }
  }

  const pending = (rows || []).filter(
    (row) => row.image_url && !isSupabaseStorageUrl(row.image_url, EVENT_IMAGES_BUCKET)
  )

  if (pending.length === 0) {
    return { total: rows?.length || 0, migrated: 0, skipped: rows?.length || 0, errors: [] }
  }

  let migrated = 0
  const errors = []

  for (let i = 0; i < pending.length; i += 1) {
    const eventRow = pending[i]
    onProgress?.({ current: i + 1, total: pending.length, title: eventRow.title })

    const rawUrl = eventRow.image_url.trim()
    if (!rawUrl.startsWith('/assets/events/')) {
      continue
    }

    const fileName = decodeURIComponent(rawUrl.replace(/^\/assets\/events\//, ''))
      .replace(/\\/g, '/')
      .replace(/^\/+/, '')

    const { url: publicUrl, error: uploadError } = await migrateLocalAssetToStorage({
      localUrl: rawUrl,
      bucket: EVENT_IMAGES_BUCKET,
      objectPath: `events/${fileName}`,
    })

    if (uploadError) {
      errors.push(`${eventRow.title}: ${uploadError.message}`)
      continue
    }

    const { error: updateError } = await updateEvent(eventRow.id, { image_url: publicUrl })
    if (updateError) {
      errors.push(`${eventRow.title} (DB update): ${updateError.message}`)
      continue
    }

    migrated += 1
  }

  return {
    total: pending.length,
    migrated,
    skipped: (rows?.length || 0) - pending.length,
    errors,
  }
}
