import { supabase } from '../lib/supabase'
import { cachedPublicQuery, invalidatePublicCache } from '../lib/queryCache'
import { LEGACY_TEAM_MEMBERS } from '../data/legacyTeamMigration'
import {
  TEAM_PHOTOS_BUCKET,
  isSupabaseStorageUrl,
  migrateLocalAssetToStorage,
} from './storageService'

function buildMemberKey(member) {
  return `${(member.section || '').trim().toLowerCase()}::${(member.category || '')
    .trim()
    .toLowerCase()}::${(member.name || '').trim().toLowerCase()}`
}

export async function getAllTeamMembers() {
  const { data, error } = await supabase
    .from('team_members')
    .select('*')
    .order('display_order', { ascending: true })
    .order('created_at', { ascending: true })

  return { data, error }
}

export async function getActiveTeamMembers() {
  return cachedPublicQuery('public:team_members', async () => {
    const { data, error } = await supabase
      .from('team_members')
      .select(
        'id,name,section,role,category,year,department,designation,image_url,linkedin_url,photo_position,display_order'
      )
      .eq('is_active', true)
      .order('display_order', { ascending: true })
      .order('created_at', { ascending: true })

    return { data, error }
  })
}

export async function createTeamMember(member) {
  const { data, error } = await supabase
    .from('team_members')
    .insert([member])
    .select()
    .maybeSingle()

  if (!error) invalidatePublicCache('public:team_members')
  return { data, error }
}

export async function updateTeamMember(id, updates) {
  const { data, error } = await supabase
    .from('team_members')
    .update(updates)
    .eq('id', id)
    .select()
    .maybeSingle()

  if (!error) invalidatePublicCache('public:team_members')
  return { data, error }
}

export async function deleteTeamMember(id) {
  const { error } = await supabase
    .from('team_members')
    .delete()
    .eq('id', id)

  if (!error) invalidatePublicCache('public:team_members')
  return { error }
}

/**
 * Idempotently imports existing hardcoded Office Bearers, MAGIC, and SCOPE members
 * into `public.team_members`. Skips matching section + category + name rows.
 */
export async function migrateLegacyTeamMembers() {
  const { data: existing, error: fetchError } = await supabase
    .from('team_members')
    .select('name, section, category')

  if (fetchError) {
    return { insertedCount: 0, skippedCount: 0, error: fetchError }
  }

  const existingKeys = new Set((existing || []).map(buildMemberKey))
  const toInsert = LEGACY_TEAM_MEMBERS.filter(
    (member) => !existingKeys.has(buildMemberKey(member))
  )

  if (toInsert.length === 0) {
    return {
      insertedCount: 0,
      skippedCount: LEGACY_TEAM_MEMBERS.length,
      error: null,
    }
  }

  const { data: inserted, error: insertError } = await supabase
    .from('team_members')
    .insert(toInsert)
    .select()

  if (insertError) {
    return { insertedCount: 0, skippedCount: 0, error: insertError }
  }

  return {
    insertedCount: inserted?.length ?? toInsert.length,
    skippedCount: LEGACY_TEAM_MEMBERS.length - toInsert.length,
    error: null,
  }
}

/**
 * Uploads any local `/assets/team/...` photos in `team_members` to the `team-photos`
 * Supabase Storage bucket (preserving folder structure & filenames), verifies public URLs,
 * and updates `team_members.image_url` in Supabase.
 */
export async function migrateTeamImagesToStorage(onProgress) {
  const { data: rows, error: fetchError } = await getAllTeamMembers()
  if (fetchError) {
    return { total: 0, migrated: 0, skipped: 0, errors: [fetchError.message] }
  }

  const pending = (rows || []).filter(
    (row) => row.image_url && !isSupabaseStorageUrl(row.image_url, TEAM_PHOTOS_BUCKET)
  )

  if (pending.length === 0) {
    return { total: rows?.length || 0, migrated: 0, skipped: rows?.length || 0, errors: [] }
  }

  let migrated = 0
  const errors = []

  for (let i = 0; i < pending.length; i += 1) {
    const member = pending[i]
    onProgress?.({ current: i + 1, total: pending.length, name: member.name })

    const rawUrl = member.image_url.trim()
    if (!rawUrl.startsWith('/assets/team/')) {
      continue
    }

    const relativePath = decodeURIComponent(rawUrl.replace(/^\/assets\/team\//, ''))
      .replace(/\\/g, '/')
      .replace(/^\/+/, '')

    const { url: publicUrl, error: uploadError } = await migrateLocalAssetToStorage({
      localUrl: rawUrl,
      bucket: TEAM_PHOTOS_BUCKET,
      objectPath: relativePath,
    })

    if (uploadError) {
      errors.push(`${member.name}: ${uploadError.message}`)
      continue
    }

    const { error: updateError } = await updateTeamMember(member.id, { image_url: publicUrl })
    if (updateError) {
      errors.push(`${member.name} (DB update): ${updateError.message}`)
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
