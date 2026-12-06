import { supabase } from '../lib/supabase'
import { LEGACY_TEAM_MEMBERS } from '../data/legacyTeamMigration'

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
  const { data, error } = await supabase
    .from('team_members')
    .select('*')
    .eq('is_active', true)
    .order('display_order', { ascending: true })
    .order('created_at', { ascending: true })

  return { data, error }
}

export async function createTeamMember(member) {
  const { data, error } = await supabase
    .from('team_members')
    .insert([member])
    .select()
    .maybeSingle()

  return { data, error }
}

export async function updateTeamMember(id, updates) {
  const { data, error } = await supabase
    .from('team_members')
    .update(updates)
    .eq('id', id)
    .select()
    .maybeSingle()

  return { data, error }
}

export async function deleteTeamMember(id) {
  const { error } = await supabase
    .from('team_members')
    .delete()
    .eq('id', id)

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
