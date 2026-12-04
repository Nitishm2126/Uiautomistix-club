/**
 * siteSettingsService.js — Sairam UiAutomistix Club
 *
 * Service layer for the `site_settings` table.
 * Supports both key-value (`key: 'registration_url', value`) and
 * single-row (`registration_url`) schemas cleanly.
 */

import { supabase } from '../lib/supabase'

const SETTING_KEY = 'registration_url'

export async function getRegistrationLink() {
  const { data, error } = await supabase
    .from('site_settings')
    .select('*')
    .limit(20)

  if (error) {
    return { url: '', error }
  }

  const rows = data || []
  const keyRow = rows.find((row) => row.key === SETTING_KEY)
  if (keyRow) {
    return { url: keyRow.value || '', error: null }
  }

  const colRow = rows.find((row) => Object.prototype.hasOwnProperty.call(row, 'registration_url'))
  if (colRow) {
    return { url: colRow.registration_url || '', error: null }
  }

  return { url: '', error: null }
}

export async function saveRegistrationLink(url) {
  const cleanUrl = (url || '').trim()

  const { data: rows, error: fetchError } = await supabase
    .from('site_settings')
    .select('*')
    .limit(20)

  if (fetchError) {
    return { url: cleanUrl, error: fetchError }
  }

  const existing = rows || []
  const keyRow = existing.find((row) => row.key === SETTING_KEY)
  if (keyRow) {
    const { data, error } = await supabase
      .from('site_settings')
      .update({ value: cleanUrl })
      .eq('id', keyRow.id)
      .select()
      .maybeSingle()
    return { url: data?.value ?? cleanUrl, error }
  }

  const colRow = existing.find((row) => Object.prototype.hasOwnProperty.call(row, 'registration_url'))
  if (colRow) {
    const { data, error } = await supabase
      .from('site_settings')
      .update({ registration_url: cleanUrl })
      .eq('id', colRow.id)
      .select()
      .maybeSingle()
    return { url: data?.registration_url ?? cleanUrl, error }
  }

  // Empty table: try key-value insert first, then fall back to registration_url column
  const { data: kvData, error: kvError } = await supabase
    .from('site_settings')
    .insert([{ key: SETTING_KEY, value: cleanUrl }])
    .select()
    .maybeSingle()

  if (!kvError) {
    return { url: kvData?.value ?? cleanUrl, error: null }
  }

  const { data: colData, error: colError } = await supabase
    .from('site_settings')
    .insert([{ registration_url: cleanUrl }])
    .select()
    .maybeSingle()

  return { url: colData?.registration_url ?? cleanUrl, error: colError }
}
