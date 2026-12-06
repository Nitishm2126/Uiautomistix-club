import { supabase } from '../lib/supabase'

export const EVENT_IMAGES_BUCKET = 'event-images'
export const TEAM_PHOTOS_BUCKET = 'team-photos'

const ALLOWED_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/svg+xml',
])

const MAX_BYTES = 5 * 1024 * 1024 // 5 MB

/**
 * Validate and upload an image file into a Supabase Storage bucket,
 * returning its public URL and object path.
 */
async function uploadImageToBucket({ bucket, folder, file, defaultBaseName }) {
  if (!file) {
    return { url: '', path: '', error: new Error('No file selected.') }
  }

  if (!ALLOWED_TYPES.has(file.type)) {
    return {
      url: '',
      path: '',
      error: new Error('Unsupported image format. Please use PNG, JPG, WEBP, GIF, or SVG.'),
    }
  }

  if (file.size > MAX_BYTES) {
    return {
      url: '',
      path: '',
      error: new Error('Image must be 5 MB or smaller.'),
    }
  }

  const safeName = file.name
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, '-')
    .replace(/^-+|-+$/g, '')
  const filePath = `${folder}/${Date.now()}-${safeName || defaultBaseName}`

  const { error: uploadError } = await supabase.storage
    .from(bucket)
    .upload(filePath, file, {
      cacheControl: '3600',
      upsert: true,
    })

  if (uploadError) {
    return { url: '', path: '', error: uploadError }
  }

  const { data } = supabase.storage
    .from(bucket)
    .getPublicUrl(filePath)

  return {
    url: data?.publicUrl || '',
    path: filePath,
    error: null,
  }
}

/**
 * Upload an event poster/image to Supabase Storage (`event-images` bucket).
 */
export async function uploadEventImage(file) {
  return uploadImageToBucket({
    bucket: EVENT_IMAGES_BUCKET,
    folder: 'events',
    file,
    defaultBaseName: 'poster',
  })
}

/**
 * Upload a team member profile photo to Supabase Storage (`team-photos` bucket).
 */
export async function uploadTeamPhoto(file, section = 'general') {
  const safeSection = (section || 'general').replace(/[^a-z0-9_-]+/gi, '-').toLowerCase()
  return uploadImageToBucket({
    bucket: TEAM_PHOTOS_BUCKET,
    folder: safeSection,
    file,
    defaultBaseName: 'avatar',
  })
}
