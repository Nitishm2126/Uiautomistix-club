import { supabase } from '../lib/supabase'

export const EVENT_IMAGES_BUCKET = 'event-images'

const ALLOWED_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/svg+xml',
])

const MAX_BYTES = 5 * 1024 * 1024 // 5 MB

/**
 * Upload an event poster/image to Supabase Storage (`event-images` bucket)
 * and return its public URL.
 */
export async function uploadEventImage(file) {
  if (!file) {
    return { url: '', error: new Error('No file selected.') }
  }

  if (!ALLOWED_TYPES.has(file.type)) {
    return {
      url: '',
      error: new Error('Unsupported image format. Please use PNG, JPG, WEBP, GIF, or SVG.'),
    }
  }

  if (file.size > MAX_BYTES) {
    return {
      url: '',
      error: new Error('Image must be 5 MB or smaller.'),
    }
  }

  const safeName = file.name
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, '-')
    .replace(/^-+|-+$/g, '')
  const filePath = `events/${Date.now()}-${safeName || 'poster'}`

  const { error: uploadError } = await supabase.storage
    .from(EVENT_IMAGES_BUCKET)
    .upload(filePath, file, {
      cacheControl: '3600',
      upsert: true,
    })

  if (uploadError) {
    return { url: '', error: uploadError }
  }

  const { data } = supabase.storage
    .from(EVENT_IMAGES_BUCKET)
    .getPublicUrl(filePath)

  return {
    url: data?.publicUrl || '',
    path: filePath,
    error: null,
  }
}
