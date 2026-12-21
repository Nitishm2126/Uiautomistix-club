import { supabase } from '../lib/supabase'
import { cachedPublicQuery, invalidatePublicCache } from '../lib/queryCache'

export async function getAllAnnouncements() {
  const { data, error } = await supabase
    .from('announcements')
    .select('*')
    .order('created_at', { ascending: false })

  return { data, error }
}

export async function getActiveAnnouncements() {
  return cachedPublicQuery('public:announcements', async () => {
    const { data, error } = await supabase
      .from('announcements')
      .select('id,title,description,poster_url,event_date,registration_url,is_active,created_at')
      .eq('is_active', true)
      .order('created_at', { ascending: false })

    return { data, error }
  })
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

  if (!error) invalidatePublicCache('public:announcements')
  return { data, error }
}

export async function updateAnnouncement(id, announcement) {
  const { data, error } = await supabase
    .from('announcements')
    .update(announcement)
    .eq('id', id)
    .select()
    .maybeSingle()

  if (!error) invalidatePublicCache('public:announcements')
  return { data, error }
}

export async function deleteAnnouncement(id) {
  const { error } = await supabase
    .from('announcements')
    .delete()
    .eq('id', id)

  if (!error) invalidatePublicCache('public:announcements')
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
