import { supabase } from '../lib/supabase'
import { cachedPublicQuery, invalidatePublicCache } from '../lib/queryCache'

/**
 * Service layer for the `site_settings` table (`registration_form_url`).
 */
export async function getRegistrationLink() {
  return cachedPublicQuery('public:reg_link', async () => {
    const { data, error } = await supabase
      .from('site_settings')
      .select('id, registration_form_url, updated_at')
      .limit(1)
      .maybeSingle()

    if (error) {
      return { url: '', updatedAt: null, error }
    }

    return {
      url: data?.registration_form_url || '',
      updatedAt: data?.updated_at || null,
      error: null,
    }
  })
}

export async function saveRegistrationLink(url) {
  const cleanUrl = (url || '').trim()

  const { data: existing, error: fetchError } = await supabase
    .from('site_settings')
    .select('id')
    .limit(1)
    .maybeSingle()

  if (fetchError) {
    return { url: cleanUrl, updatedAt: null, error: fetchError }
  }

  if (existing?.id) {
    const { data, error } = await supabase
      .from('site_settings')
      .update({
        registration_form_url: cleanUrl || null,
        updated_at: new Date().toISOString(),
      })
      .eq('id', existing.id)
      .select('id, registration_form_url, updated_at')
      .maybeSingle()

    if (!error) invalidatePublicCache('public:reg_link')
    return {
      url: data?.registration_form_url || '',
      updatedAt: data?.updated_at || null,
      error,
    }
  }

  const { data, error } = await supabase
    .from('site_settings')
    .insert([
      {
        registration_form_url: cleanUrl || null,
        updated_at: new Date().toISOString(),
      },
    ])
    .select('id, registration_form_url, updated_at')
    .maybeSingle()

  if (!error) invalidatePublicCache('public:reg_link')
  return {
    url: data?.registration_form_url || '',
    updatedAt: data?.updated_at || null,
    error,
  }
}
