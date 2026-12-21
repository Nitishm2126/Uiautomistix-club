import { supabase } from '../lib/supabase'
import { cachedPublicQuery, invalidatePublicCache } from '../lib/queryCache'
import {
  DEFAULT_RECOGNITION_SETTINGS,
  LEGACY_RECOGNITION_ENTRIES,
  LEGACY_RECOGNITION_POSTER_PATH,
} from '../data/legacyRecognitionMigration'
import {
  RECOGNITION_IMAGES_BUCKET,
  isSupabaseStorageUrl,
  migrateLocalAssetToStorage,
} from './storageService'

export function isRecognitionSchemaMissing(err) {
  if (!err) return false
  const code = String(err.code || '')
  const msg = String(err.message || '')
  return (
    code === 'PGRST205' ||
    code === '42P01' ||
    msg.includes('Could not find the table') ||
    msg.includes('does not exist')
  )
}

function buildEntryKey(item) {
  return `${(item.academic_year || '').trim().toLowerCase()}::${(item.student_name || '').trim().toLowerCase()}`
}

async function clearOtherCurrentEntries(excludeId = null) {
  let query = supabase
    .from('global_recognition_entries')
    .update({ is_current: false })
    .eq('is_current', true)

  if (excludeId) {
    query = query.neq('id', excludeId)
  }

  const { error } = await query
  return { error }
}

/**
 * Fetches Global Recognition for the public website.
 * Handles:
 * - 'published': returns live Supabase settings + active entries
 * - 'unpublished': admin explicitly unpublished the section (hide publicly)
 * - 'fallback': table not created/seeded yet or transient network failure -> safe legacy fallback
 */
export async function getPublicRecognition() {
  return cachedPublicQuery('public:recognition', async () => {
    const [statusRes, settingsRes, entriesRes] = await Promise.all([
      supabase.rpc('get_global_recognition_status').maybeSingle(),
      supabase
        .from('global_recognition_settings')
        .select('eyebrow,heading,description,poster_url,is_published')
        .eq('is_published', true)
        .maybeSingle(),
      supabase
        .from('global_recognition_entries')
        .select('id,academic_year,student_name,display_order,is_current')
        .eq('is_active', true)
        .order('display_order', { ascending: true })
        .order('created_at', { ascending: true }),
    ])

    if (
      isRecognitionSchemaMissing(settingsRes.error) ||
      isRecognitionSchemaMissing(entriesRes.error)
    ) {
      return {
        status: 'fallback',
        settings: DEFAULT_RECOGNITION_SETTINGS,
        entries: LEGACY_RECOGNITION_ENTRIES,
        error: null,
      }
    }

    if (settingsRes.error || entriesRes.error) {
      return {
        status: 'fallback',
        settings: DEFAULT_RECOGNITION_SETTINGS,
        entries: LEGACY_RECOGNITION_ENTRIES,
        error: settingsRes.error || entriesRes.error,
      }
    }

    const rpcData = !statusRes.error ? statusRes.data : null

    if (rpcData && rpcData.has_settings && rpcData.is_published === false) {
      return {
        status: 'unpublished',
        settings: null,
        entries: [],
        error: null,
      }
    }

    if ((rpcData && !rpcData.has_settings) || (!settingsRes.data && !rpcData)) {
      return {
        status: 'fallback',
        settings: DEFAULT_RECOGNITION_SETTINGS,
        entries: LEGACY_RECOGNITION_ENTRIES,
        error: null,
      }
    }

    return {
      status: 'published',
      settings: settingsRes.data || DEFAULT_RECOGNITION_SETTINGS,
      entries: entriesRes.data || [],
      error: null,
    }
  })
}

export async function getAdminRecognition() {
  const [settingsRes, entriesRes] = await Promise.all([
    supabase
      .from('global_recognition_settings')
      .select('*')
      .eq('singleton_key', 'default')
      .maybeSingle(),
    supabase
      .from('global_recognition_entries')
      .select('*')
      .order('display_order', { ascending: true })
      .order('created_at', { ascending: true }),
  ])

  const schemaMissing =
    isRecognitionSchemaMissing(settingsRes.error) ||
    isRecognitionSchemaMissing(entriesRes.error)

  return {
    settings: settingsRes.data || null,
    entries: entriesRes.data || [],
    schemaMissing,
    error: settingsRes.error || entriesRes.error || null,
  }
}

export async function saveRecognitionSettings(updates) {
  const payload = {
    singleton_key: 'default',
    eyebrow: (updates.eyebrow || 'Global Recognition').trim() || 'Global Recognition',
    heading: (updates.heading || '').trim(),
    description: (updates.description || '').trim(),
    poster_url: updates.poster_url || null,
    is_published: Boolean(updates.is_published),
  }

  const { data, error } = await supabase
    .from('global_recognition_settings')
    .upsert(payload, { onConflict: 'singleton_key' })
    .select()
    .maybeSingle()

  return { data, error }
}

export async function createRecognitionEntry(entry) {
  if (entry.is_current) {
    const { error: clearError } = await clearOtherCurrentEntries()
    if (clearError) return { data: null, error: clearError }
  }

  const { data, error } = await supabase
    .from('global_recognition_entries')
    .insert([
      {
        academic_year: entry.academic_year.trim(),
        student_name: entry.student_name.trim(),
        display_order: Math.max(0, Number(entry.display_order) || 0),
        is_current: Boolean(entry.is_current),
        is_active: entry.is_active !== false,
      },
    ])
    .select()
    .maybeSingle()

  return { data, error }
}

export async function updateRecognitionEntry(id, updates) {
  if (updates.is_current === true) {
    const { error: clearError } = await clearOtherCurrentEntries(id)
    if (clearError) return { data: null, error: clearError }
  }

  const cleanUpdates = { ...updates }
  if (typeof cleanUpdates.academic_year === 'string') {
    cleanUpdates.academic_year = cleanUpdates.academic_year.trim()
  }
  if (typeof cleanUpdates.student_name === 'string') {
    cleanUpdates.student_name = cleanUpdates.student_name.trim()
  }
  if (cleanUpdates.display_order !== undefined) {
    cleanUpdates.display_order = Math.max(0, Number(cleanUpdates.display_order) || 0)
  }

  const { data, error } = await supabase
    .from('global_recognition_entries')
    .update(cleanUpdates)
    .eq('id', id)
    .select()
    .maybeSingle()

  return { data, error }
}

export async function setCurrentRecognitionEntry(id) {
  const { error: clearError } = await clearOtherCurrentEntries(id)
  if (clearError) return { data: null, error: clearError }

  const { data, error } = await supabase
    .from('global_recognition_entries')
    .update({ is_current: true, is_active: true })
    .eq('id', id)
    .select()
    .maybeSingle()

  return { data, error }
}

export async function deleteRecognitionEntry(id) {
  const { error } = await supabase
    .from('global_recognition_entries')
    .delete()
    .eq('id', id)

  if (!error) invalidatePublicCache('public:recognition')
  return { error }
}

/**
 * Idempotently seeds settings + 5 legacy Global Recognition entries if missing.
 */
export async function migrateLegacyRecognition() {
  const { data: existingSettings, error: settingsCheckErr } = await supabase
    .from('global_recognition_settings')
    .select('id')
    .eq('singleton_key', 'default')
    .maybeSingle()

  if (settingsCheckErr) {
    return { insertedCount: 0, skippedCount: 0, error: settingsCheckErr }
  }

  if (!existingSettings) {
    const { error: insertSettingsErr } = await supabase
      .from('global_recognition_settings')
      .insert([DEFAULT_RECOGNITION_SETTINGS])

    if (insertSettingsErr) {
      return { insertedCount: 0, skippedCount: 0, error: insertSettingsErr }
    }
  }

  const { data: existingEntries, error: entriesCheckErr } = await supabase
    .from('global_recognition_entries')
    .select('academic_year, student_name, is_current')

  if (entriesCheckErr) {
    return { insertedCount: 0, skippedCount: 0, error: entriesCheckErr }
  }

  const existingKeys = new Set((existingEntries || []).map(buildEntryKey))
  const hasAnyCurrent = (existingEntries || []).some((row) => row.is_current)

  const toInsert = LEGACY_RECOGNITION_ENTRIES.filter(
    (item) => !existingKeys.has(buildEntryKey(item))
  ).map((item) => ({
    ...item,
    is_current: hasAnyCurrent ? false : item.is_current,
  }))

  if (toInsert.length === 0) {
    return {
      insertedCount: 0,
      skippedCount: LEGACY_RECOGNITION_ENTRIES.length,
      error: null,
    }
  }

  const { error: insertErr } = await supabase
    .from('global_recognition_entries')
    .insert(toInsert)

  if (insertErr) {
    return { insertedCount: 0, skippedCount: 0, error: insertErr }
  }

  return {
    insertedCount: toInsert.length,
    skippedCount: LEGACY_RECOGNITION_ENTRIES.length - toInsert.length,
    error: null,
  }
}

/**
 * Migrates the local `/assets/events/global-stage-champions.jpg` poster into the
 * `recognition-images` Supabase Storage bucket and updates settings.poster_url.
 */
export async function migrateRecognitionPosterToStorage(currentPosterUrl = null) {
  const sourcePath =
    currentPosterUrl && currentPosterUrl.startsWith('/assets/')
      ? currentPosterUrl
      : LEGACY_RECOGNITION_POSTER_PATH

  if (currentPosterUrl && isSupabaseStorageUrl(currentPosterUrl, RECOGNITION_IMAGES_BUCKET)) {
    return { migrated: false, url: currentPosterUrl, error: null }
  }

  const fileName = sourcePath.split('/').pop() || 'global-stage-champions.jpg'
  const { url, error: uploadError } = await migrateLocalAssetToStorage({
    localUrl: sourcePath,
    bucket: RECOGNITION_IMAGES_BUCKET,
    objectPath: `global-recognition/${fileName}`,
  })

  if (uploadError || !url) {
    return {
      migrated: false,
      url: null,
      error: uploadError || new Error('Poster upload failed.'),
    }
  }

  const { data: settingsRow } = await supabase
    .from('global_recognition_settings')
    .select('*')
    .eq('singleton_key', 'default')
    .maybeSingle()

  const payload = settingsRow
    ? { ...settingsRow, poster_url: url }
    : { ...DEFAULT_RECOGNITION_SETTINGS, poster_url: url }

  const { error: saveErr } = await saveRecognitionSettings(payload)
  if (saveErr) {
    return { migrated: false, url: null, error: saveErr }
  }

  return { migrated: true, url, error: null }
}
