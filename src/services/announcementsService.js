/**
 * announcementsService.js — Sairam UiAutomistix Club
 *
 * Service layer for the `announcements` table.
 */

import { supabase } from '../lib/supabase'

/**
 * Fetch all announcements (for admin management, most recent first).
 */
export async function getAllAnnouncements() {
  const { data, error } = await supabase
    .from('announcements')
    .select('*')
    .order('created_at', { ascending: false })

  return { data, error }
}

/**
 * Fetch the current active announcement (if any).
 */
export async function getActiveAnnouncement() {
  const { data, error } = await supabase
    .from('announcements')
    .select('*')
    .eq('is_active', true)
    .maybeSingle()

  return { data, error }
}

/**
 * Create a new announcement.
 */
export async function createAnnouncement(announcement) {
  const { data, error } = await supabase
    .from('announcements')
    .insert([announcement])
    .select()
    .maybeSingle()

  return { data, error }
}

/**
 * Update an existing announcement by ID.
 */
export async function updateAnnouncement(id, announcement) {
  const { data, error } = await supabase
    .from('announcements')
    .update(announcement)
    .eq('id', id)
    .select()
    .maybeSingle()

  return { data, error }
}

/**
 * Delete an announcement by ID.
 */
export async function deleteAnnouncement(id) {
  const { error } = await supabase
    .from('announcements')
    .delete()
    .eq('id', id)

  return { error }
}

/**
 * Upsert an announcement (authenticated admins only).
 */
export async function upsertAnnouncement(announcement) {
  const { data, error } = await supabase
    .from('announcements')
    .upsert(announcement)
    .select()
    .maybeSingle()

  return { data, error }
}
