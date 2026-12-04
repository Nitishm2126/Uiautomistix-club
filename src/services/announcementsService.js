import { supabase } from '../lib/supabase'

export async function getAllAnnouncements() {
  const { data, error } = await supabase
    .from('announcements')
    .select('*')
    .order('created_at', { ascending: false })

  return { data, error }
}

export async function getActiveAnnouncements() {
  const { data, error } = await supabase
    .from('announcements')
    .select('*')
    .eq('is_active', true)
    .order('created_at', { ascending: false })

  return { data, error }
}

export async function getActiveAnnouncement() {
  const { data, error } = await supabase
    .from('announcements')
    .select('*')
    .eq('is_active', true)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle()

  return { data, error }
}

export async function createAnnouncement(announcement) {
  const { data, error } = await supabase
    .from('announcements')
    .insert([announcement])
    .select()
    .maybeSingle()

  return { data, error }
}

export async function updateAnnouncement(id, announcement) {
  const { data, error } = await supabase
    .from('announcements')
    .update(announcement)
    .eq('id', id)
    .select()
    .maybeSingle()

  return { data, error }
}

export async function deleteAnnouncement(id) {
  const { error } = await supabase
    .from('announcements')
    .delete()
    .eq('id', id)

  return { error }
}

export async function upsertAnnouncement(announcement) {
  const { data, error } = await supabase
    .from('announcements')
    .upsert(announcement)
    .select()
    .maybeSingle()

  return { data, error }
}
