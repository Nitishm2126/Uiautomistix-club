import { supabase } from '../lib/supabase'
import { LEGACY_WEBSITE_EVENTS } from '../data/legacyEventsMigration'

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
